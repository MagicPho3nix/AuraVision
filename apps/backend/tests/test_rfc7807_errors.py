from fastapi.testclient import TestClient


def test_invalid_payload_returns_rfc7807(client: TestClient):
    # Brak wymaganego pola client_telemetry
    invalid_payload = {
        "image_data": "invalid_base64_short",
        "mode": "spatial_safety",
        "user_locale": "pl_PL",
    }

    response = client.post("/v1/vision/describe", json=invalid_payload)
    assert response.status_code == 422
    assert "application/problem+json" in response.headers["content-type"]

    data = response.json()
    assert data["status"] == 422
    assert data["error_code"] == "INVALID_PAYLOAD"
    assert "tts_feedback_pl" in data
    assert len(data["tts_feedback_pl"]) > 0


def test_corrupted_base64_returns_rfc7807(client: TestClient):
    payload = {
        "image_data": "A" * 120 + "!@#$%^&*()_invalid_base64",
        "mode": "spatial_safety",
        "user_locale": "pl_PL",
        "client_telemetry": {
            "capture_duration_ms": 50,
            "device_model": "Test",
            "os_version": "1.0",
            "network_type": "wifi",
        },
    }

    response = client.post("/v1/vision/describe", json=payload)
    assert response.status_code == 400
    assert "application/problem+json" in response.headers["content-type"]

    data = response.json()
    assert data["status"] == 400
    assert data["error_code"] == "INVALID_PAYLOAD"
    assert "tts_feedback_pl" in data
