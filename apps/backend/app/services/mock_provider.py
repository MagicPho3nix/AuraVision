import asyncio
import time
from app.core.config import settings
from app.schemas.vision import (
    InferenceMetrics,
    OperationalMode,
    VisionDescribeRequest,
    VisionDescribeResponse,
)

MOCK_NARRATIONS: dict[OperationalMode, str] = {
    OperationalMode.spatial_safety: (
        "Przed tobą w odległości dwóch metrów znajduje się wolne przejście. "
        "Ścieżka po prawej stronie jest bezpieczna, brak przeszkód naziemnych."
    ),
    OperationalMode.text_detail: (
        "Odczytany tekst: Gabinet 104, godziny przyjęć od 9 do 15."
    ),
}


class MockVisionProvider:
    """Dostawca syntetycznej audiodeskrypcji do testów deweloperskich bez GPU."""

    @staticmethod
    async def generate_description(
        request: VisionDescribeRequest,
    ) -> VisionDescribeResponse:
        start_time = time.perf_counter()

        # Symulacja realistycznego czasu generacji modelu (np. 800 ms)
        delay_seconds = settings.MOCK_LATENCY_MS / 1000.0
        await asyncio.sleep(delay_seconds)

        elapsed_ms = int((time.perf_counter() - start_time) * 1000)
        ttft_ms = min(250, int(elapsed_ms * 0.35))
        generation_ms = max(0, elapsed_ms - ttft_ms)

        narration = MOCK_NARRATIONS[request.mode]

        return VisionDescribeResponse(
            narration=narration,
            priority_level="normal",
            mode=request.mode,
            metrics=InferenceMetrics(
                vllm_ttft_ms=ttft_ms,
                vllm_generation_ms=generation_ms,
                server_total_duration_ms=elapsed_ms,
                generated_tokens_count=len(narration.split()),
            ),
        )


mock_vision_provider = MockVisionProvider()

