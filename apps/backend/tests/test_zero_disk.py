import os
from fastapi.testclient import TestClient


def test_zero_disk_footprint_during_inference(
    client: TestClient, sample_valid_base64_jpeg: str
):
    """Weryfikuje: brak zapisu klatki na dysku serwera."""
    before_files = set(os.listdir("."))

    payload = {
        "image_data": sample_valid_base64_jpeg,
        "mode": "spatial_safety",
        "user_locale": "pl_PL",
        "client_telemetry": {
            "capture_duration_ms": 75,
            "device_model": "ZeroDiskTester",
            "os_version": "Linux 6.1",
            "network_type": "wifi",
        },
    }

    response = client.post("/v1/vision/describe", json=payload)
    assert response.status_code == 200

    after_files = set(os.listdir("."))
    # Na dysku nie pojawił się żaden nowy plik tymczasowy
    assert before_files == after_files

