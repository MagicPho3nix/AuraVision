"""Testy jednostkowe budżetu opóźnień i parametrów dekodowania tokenów.
Scenariusze testowe opracowane przy wsparciu Gemini 3.8 Flash.
"""

from fastapi.testclient import TestClient
from app.core.config import settings


def test_latency_budget_configuration():
    """Weryfikuje konfigurację budżetu opóźnień i ograniczeń generacji tokenów."""
    assert settings.LATENCY_BUDGET_MAX_E2E_MS == 2000
    assert settings.LATENCY_BUDGET_TARGET_MS == 1540
    assert settings.VLLM_MAX_TOKENS <= 60
    assert settings.VLLM_TEMPERATURE <= 0.2
    assert settings.VLLM_TOP_P == 0.9
    assert "\n\n" in settings.VLLM_STOP_SEQUENCES
    assert settings.MOCK_LATENCY_MS <= 1000


def test_server_timing_header_structure(
    client: TestClient, sample_valid_base64_jpeg: str
):
    """Sprawdza poprawność nagłówka Server-Timing z metrykami potoku inferencji."""
    payload = {
        "image_data": sample_valid_base64_jpeg,
        "mode": "spatial_safety",
        "user_locale": "pl_PL",
        "client_telemetry": {
            "capture_duration_ms": 90,
            "device_model": "Pixel 8",
            "os_version": "Android 14",
            "network_type": "cellular",
        },
    }

    response = client.post("/v1/vision/describe", json=payload)
    assert response.status_code == 200
    assert "server-timing" in response.headers

    timing_header = response.headers["server-timing"]
    assert "total;dur=" in timing_header
    assert "vllm_ttft;dur=" in timing_header
    assert "vllm_gen;dur=" in timing_header


def test_response_metrics_contain_budget_breakdown(
    client: TestClient, sample_valid_base64_jpeg: str
):
    """Weryfikuje, że obiekt odpowiedzi zawiera kompletne metryki czasu procesowania."""
    payload = {
        "image_data": sample_valid_base64_jpeg,
        "mode": "spatial_safety",
        "user_locale": "pl_PL",
        "client_telemetry": {
            "capture_duration_ms": 110,
            "device_model": "iPhone 15",
            "os_version": "iOS 17.4",
            "network_type": "wifi",
        },
    }

    response = client.post("/v1/vision/describe", json=payload)
    data = response.json()

    assert "metrics" in data
    metrics = data["metrics"]
    assert metrics["vllm_ttft_ms"] >= 0
    assert metrics["vllm_generation_ms"] >= 0
    assert metrics["server_total_duration_ms"] >= 0
    assert metrics["generated_tokens_count"] <= settings.VLLM_MAX_TOKENS
