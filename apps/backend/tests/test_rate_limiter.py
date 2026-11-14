"""Testy zabezpieczenia GPU przed przeciążeniem (Rate Limiter)."""

from app.core.config import settings


def test_rate_limiter_blocks_burst(client, sample_valid_base64_jpeg):
    """Weryfikuje blokadę nadmiarowych zapytań i format błędu 429 RFC 7807."""
    original_limit = settings.RATE_LIMIT_PER_MINUTE
    original_enabled = settings.RATE_LIMIT_ENABLED
    try:
        settings.RATE_LIMIT_ENABLED = True
        settings.RATE_LIMIT_PER_MINUTE = 3

        payload = {
            "image_data": sample_valid_base64_jpeg,
            "mode": "spatial_safety",
            "user_locale": "pl_PL",
            "client_telemetry": {
                "capture_duration_ms": 100,
                "device_model": "Test",
                "os_version": "iOS 18",
                "network_type": "wifi",
            },
        }

        # 3 pierwsze zapytania powinny przejść pomyślnie
        for _ in range(3):
            res = client.post("/v1/vision/describe", json=payload, headers={"X-Forwarded-For": "192.168.1.50"})
            assert res.status_code == 200
            assert "X-RateLimit-Remaining" in res.headers

        # 4. zapytanie powinno zostać odrzucone z kodem 429
        res_blocked = client.post("/v1/vision/describe", json=payload, headers={"X-Forwarded-For": "192.168.1.50"})
        assert res_blocked.status_code == 429
        assert "Retry-After" in res_blocked.headers
        data = res_blocked.json()
        assert data["error_code"] == "SERVER_OVERLOAD"
        assert "Wysyłasz zapytania zbyt szybko" in data["tts_feedback_pl"]
    finally:
        settings.RATE_LIMIT_PER_MINUTE = original_limit
        settings.RATE_LIMIT_ENABLED = original_enabled


def test_health_check_excluded_from_rate_limit(client):
    """Endpoint /health nie może być blokowany przez rate limiter."""
    for _ in range(10):
        res = client.get("/health", headers={"X-Forwarded-For": "192.168.1.99"})
        assert res.status_code == 200
