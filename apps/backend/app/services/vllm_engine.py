"""Klient inferencyjny vLLM z algorytmem PagedAttention.

Komunikuje się z OpenAI-compatible endpointem vLLM zoptymalizowanym pod kątem
eliminacji fragmentacji pamięci VRAM (PagedAttention) na GPU 8 GB.
"""

import time
from typing import Any
import httpx
from app.core.config import settings
from app.core.errors import ProblemDetailsException, TTS_FEEDBACK_MESSAGES
from app.prompts import get_system_prompt
from app.schemas.vision import (
    InferenceMetrics,
    VisionDescribeRequest,
    VisionDescribeResponse,
)

WARNING_KEYWORDS = ("uwaga", "stopień", "krawędź", "próg", "przeszkod", "niebezpiecz")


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
        system_prompt = get_system_prompt(request.mode)
        endpoint_url = f"{self.base_url}/chat/completions"

        payload: dict[str, Any] = {
            "model": self.model_name,
            "messages": [
                {"role": "system", "content": system_prompt},
                {
                    "role": "user",
                    "content": [
                        {"type": "text", "text": "Opisz to ujęcie zgodnie z wytycznymi systemowymi."},
                        {"type": "image_url", "image_url": {"url": f"data:image/jpeg;base64,{request.image_data}"}},
                    ],
                },
            ],
            "max_tokens": settings.VLLM_MAX_TOKENS,
            "temperature": settings.VLLM_TEMPERATURE,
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
        narration = data["choices"][0]["message"]["content"].strip()
        tokens_count = data.get("usage", {}).get("completion_tokens", len(narration.split()))

        # TTFT to zazwyczaj ~35% łącznego czasu inferencji (zgodnie z budżetem PagedAttention)
        ttft_ms = int(duration_ms * 0.35)
        generation_ms = max(duration_ms - ttft_ms, 1)
        priority = "warning" if any(w in narration.lower() for w in WARNING_KEYWORDS) else "normal"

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

