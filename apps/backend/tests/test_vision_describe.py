from fastapi.testclient import TestClient


def test_vision_describe_spatial_safety(
    client: TestClient, sample_valid_base64_jpeg: str
):
    payload = {
        "image_data": sample_valid_base64_jpeg,
        "mode": "spatial_safety",
        "user_locale": "pl_PL",
        "client_telemetry": {
            "capture_duration_ms": 94,
            "device_model": "Google Pixel 8",
            "os_version": "Android 14",
            "network_type": "cellular",
        },
    }

    response = client.post("/v1/vision/describe", json=payload)
    assert response.status_code == 200
    data = response.json()

    assert data["mode"] == "spatial_safety"
    assert "przejście" in data["narration"].lower()
    assert data["priority_level"] in ["normal", "warning"]
    assert "metrics" in data
    assert data["metrics"]["vllm_ttft_ms"] >= 0
    assert data["metrics"]["server_total_duration_ms"] >= 0
    assert data["metrics"]["generated_tokens_count"] > 0


def test_vision_describe_text_detail(
    client: TestClient, sample_valid_base64_jpeg: str
):
    payload = {
        "image_data": sample_valid_base64_jpeg,
        "mode": "text_detail",
        "user_locale": "pl_PL",
        "client_telemetry": {
            "capture_duration_ms": 110,
            "device_model": "iPhone 15 Pro",
            "os_version": "iOS 17.4",
            "network_type": "wifi",
        },
    }

    response = client.post("/v1/vision/describe", json=payload)
    assert response.status_code == 200
    data = response.json()

    assert data["mode"] == "text_detail"
    assert "tekst" in data["narration"].lower()
    assert data["priority_level"] == "normal"
    assert data["metrics"]["generated_tokens_count"] > 0
