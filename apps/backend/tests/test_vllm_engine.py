"""Testy jednostkowe klienta silnika vLLM z PagedAttention."""

from unittest.mock import AsyncMock, patch
import httpx
import pytest
from app.core.errors import ProblemDetailsException
from app.schemas.vision import (
    ClientTelemetry,
    OperationalMode,
    VisionDescribeRequest,
)
from app.services.vllm_engine import VLLMEngineClient


@pytest.fixture
def sample_request() -> VisionDescribeRequest:
    return VisionDescribeRequest(
        image_data="A" * 120,
        mode=OperationalMode.spatial_safety,
        user_locale="pl_PL",
        client_telemetry=ClientTelemetry(
            capture_duration_ms=80,
            device_model="Test Phone",
            os_version="Android 14",
            network_type="wifi",
        ),
    )


@pytest.mark.asyncio
async def test_vllm_generate_description_success(sample_request):
    """Weryfikuje poprawną odpowiedź vLLM i wyliczenie metryk."""
    mock_response = httpx.Response(
        status_code=200,
        json={
            "choices": [{"message": {"content": "Przejście wolne, brak przeszkód."}}],
            "usage": {"completion_tokens": 12},
        },
        request=httpx.Request("POST", "http://test/v1/chat/completions"),
    )

    client = VLLMEngineClient(base_url="http://test/v1", model_name="test-model")
    with patch("httpx.AsyncClient.post", new_callable=AsyncMock, return_value=mock_response):
        res = await client.generate_description(sample_request)

    assert res.narration == "Przejście wolne, brak przeszkód."
    assert res.priority_level == "normal"
    assert res.mode == OperationalMode.spatial_safety
    assert res.metrics.generated_tokens_count == 12
    assert res.metrics.vllm_ttft_ms >= 0


@pytest.mark.asyncio
async def test_vllm_priority_warning_detection(sample_request):
    """Weryfikuje podwyższenie priorytetu do 'warning' przy wykryciu przeszkody."""
    mock_response = httpx.Response(
        status_code=200,
        json={
            "choices": [{"message": {"content": "Uwaga! Stopień w dół bezpośrednio przed tobą."}}],
            "usage": {"completion_tokens": 15},
        },
        request=httpx.Request("POST", "http://test/v1/chat/completions"),
    )

    client = VLLMEngineClient(base_url="http://test/v1")
    with patch("httpx.AsyncClient.post", new_callable=AsyncMock, return_value=mock_response):
        res = await client.generate_description(sample_request)

    assert res.priority_level == "warning"


@pytest.mark.asyncio
async def test_vllm_timeout_raises_rfc7807(sample_request):
    """Weryfikuje obsługę timeoutu vLLM z kodem 504 i polskim komunikatem."""
    client = VLLMEngineClient(base_url="http://test/v1")
    with patch("httpx.AsyncClient.post", side_effect=httpx.TimeoutException("Timeout")):
        with pytest.raises(ProblemDetailsException) as exc_info:
            await client.generate_description(sample_request)

    assert exc_info.value.status_code == 504
    assert exc_info.value.error_code == "NETWORK_TIMEOUT"
    assert "Przekroczono limit czasu" in exc_info.value.tts_feedback_pl


@pytest.mark.asyncio
async def test_vllm_connection_error_raises_rfc7807(sample_request):
    """Weryfikuje obsługę braku połączenia z vLLM (503 SERVER_OVERLOAD)."""
    client = VLLMEngineClient(base_url="http://test/v1")
    with patch("httpx.AsyncClient.post", side_effect=httpx.ConnectError("Connection refused")):
        with pytest.raises(ProblemDetailsException) as exc_info:
            await client.generate_description(sample_request)

    assert exc_info.value.status_code == 503
    assert exc_info.value.error_code == "SERVER_OVERLOAD"

