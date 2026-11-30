import time
from typing import Any
import httpx
from app.core.config import settings
from app.core.errors import ProblemDetailsException, TTS_FEEDBACK_MESSAGES
from app.services.prompt_builder import prompt_builder
from app.schemas.vision import (
    InferenceMetrics,
    OperationalMode,
    VisionDescribeRequest,
    VisionDescribeResponse,
)

WARNING_KEYWORDS = ("uwaga", "stopień", "krawędź", "próg", "przeszkod", "niebezpiecz")


def clean_truncated_narration(text: str) -> str:
    """Obcina uciętą końcówkę wypowiedzi do ostatniej pełnej kropki lub znaku zapytania.
    Funkcja pomocnicza opracowana przy wsparciu Gemini 3.8 Flash.
    """
    trimmed = text.strip()
    if not trimmed:
        return trimmed
    if trimmed[-1] in (".", "!", "?"):
        return trimmed
    last_punct = max(trimmed.rfind("."), trimmed.rfind("!"), trimmed.rfind("?"))
    if last_punct > 15:
        return trimmed[: last_punct + 1].strip()
    return trimmed + "."


class VLLMEngineClient:
    """Asynchroniczny klient silnika inferencyjnego vLLM."""

    def __init__(self, base_url: str | None = None, model_name: str | None = None) -> None:
        self.base_url = (base_url or settings.VLLM_API_BASE_URL).rstrip("/")
        self.model_name = model_name or settings.VLLM_MODEL_NAME

    async def generate_description(
        self, request: VisionDescribeRequest
    ) -> VisionDescribeResponse:
        """Wysyła kadr i prompt do silnika vLLM, zwracając audiodeskrypcję i metryki."""
        start_time = time.perf_counter()
        endpoint_url = f"{self.base_url}/chat/completions"
        max_tokens = (
            settings.VLLM_TEXT_MAX_TOKENS
            if request.mode == OperationalMode.text_detail
            else settings.VLLM_MAX_TOKENS
        )

        payload: dict[str, Any] = {
            "model": self.model_name,
            "messages": prompt_builder.build_chat_messages(request),
            "max_tokens": max_tokens,
            "temperature": settings.VLLM_TEMPERATURE,
            "top_p": settings.VLLM_TOP_P,
            "stop": settings.VLLM_STOP_SEQUENCES,
        }

        try:
            async with httpx.AsyncClient(timeout=settings.VLLM_TIMEOUT_SECONDS) as client:
                response = await client.post(endpoint_url, json=payload)
        except httpx.TimeoutException as exc:
            raise ProblemDetailsException(
                status_code=504,
                error_code="NETWORK_TIMEOUT",
                title="vLLM Inference Timeout",
                detail=f"Silnik vLLM nie odpowiedział w limicie {settings.VLLM_TIMEOUT_SECONDS}s.",
                tts_feedback_pl=TTS_FEEDBACK_MESSAGES["NETWORK_TIMEOUT"],
                type_uri="https://auravision.app/errors/network-timeout",
            ) from exc
        except httpx.RequestError as exc:
            raise ProblemDetailsException(
                status_code=503,
                error_code="SERVER_OVERLOAD",
                title="vLLM Connection Error",
                detail=f"Brak połączenia z kontenerem vLLM: {exc}",
                tts_feedback_pl=TTS_FEEDBACK_MESSAGES["SERVER_OVERLOAD"],
                type_uri="https://auravision.app/errors/server-overload",
            ) from exc

        if response.status_code != 200:
            raise ProblemDetailsException(
                status_code=502,
                error_code="INTERNAL_AI_ERROR",
                title="vLLM Inference Error",
                detail=f"Błąd silnika vLLM ({response.status_code}): {response.text}",
                tts_feedback_pl=TTS_FEEDBACK_MESSAGES["INTERNAL_AI_ERROR"],
                type_uri="https://auravision.app/errors/internal-ai-error",
            )

        duration_ms = int((time.perf_counter() - start_time) * 1000)
        data = response.json()
        raw_narration = data["choices"][0]["message"]["content"].strip()
        narration = clean_truncated_narration(raw_narration)
        tokens_count = data.get("usage", {}).get("completion_tokens", len(narration.split()))

        # Szacowanie TTFT (~35% łącznego czasu inferencji)
        ttft_ms = int(duration_ms * 0.35)
        generation_ms = max(duration_ms - ttft_ms, 1)
        priority = "warning" if any(w in narration.lower() for w in WARNING_KEYWORDS) else "normal"

        # Logowanie metryk telemetrycznych bez utrwalania treści opisu
        log_msg = f"[AuraVision Telemetry] Tryb: {request.mode.value} | Czas: {duration_ms}ms | Tokeny: {tokens_count} | Priorytet: {priority}"
        print(log_msg, flush=True)

        return VisionDescribeResponse(
            narration=narration,
            priority_level=priority,
            mode=request.mode,
            metrics=InferenceMetrics(
                vllm_ttft_ms=ttft_ms,
                vllm_generation_ms=generation_ms,
                server_total_duration_ms=duration_ms,
                generated_tokens_count=tokens_count,
            ),
        )


vllm_engine_client = VLLMEngineClient()
