"""Testy jednostkowe dynamicznego routera modeli (mock vs vLLM)."""

from unittest.mock import AsyncMock, patch
import pytest
from app.core.config import settings
from app.schemas.vision import (
    ClientTelemetry,
    InferenceMetrics,
    OperationalMode,
    VisionDescribeRequest,
    VisionDescribeResponse,
)
from app.services.model_router import ModelRouter


@pytest.fixture
def sample_request() -> VisionDescribeRequest:
    return VisionDescribeRequest(
        image_data="A" * 120,
        mode=OperationalMode.spatial_safety,
        user_locale="pl_PL",
        client_telemetry=ClientTelemetry(
            capture_duration_ms=50,
            device_model="Test Phone",
            os_version="iOS 18.0",
            network_type="wifi",
        ),
    )


@pytest.mark.asyncio
async def test_router_dispatches_to_mock(sample_request):
    """Gdy MOCK_AI_RESPONSE=True, router używa mock_providera."""
    router = ModelRouter()
    settings.MOCK_AI_RESPONSE = True
    settings.MOCK_LATENCY_MS = 2

    res = await router.describe(sample_request)
    assert res.metrics.vllm_ttft_ms >= 0
    assert "brak przeszkód" in res.narration


@pytest.mark.asyncio
async def test_router_dispatches_to_vllm(sample_request):
    """Gdy MOCK_AI_RESPONSE=False, router odpytuje vllm_engine_client."""
    router = ModelRouter()
    settings.MOCK_AI_RESPONSE = False

    fake_response = VisionDescribeResponse(
        narration="Odpowiedź bezpośrednio z kontenera vLLM.",
        priority_level="normal",
        mode=OperationalMode.spatial_safety,
        metrics=InferenceMetrics(
            vllm_ttft_ms=120,
            vllm_generation_ms=200,
            server_total_duration_ms=320,
            generated_tokens_count=8,
        ),
    )

    with patch.object(router.vllm_client, "generate_description", new_callable=AsyncMock, return_value=fake_response):
        res = await router.describe(sample_request)

    assert res.narration == "Odpowiedź bezpośrednio z kontenera vLLM."
    assert res.metrics.vllm_ttft_ms == 120

