"""Testy nagłówków bezpieczeństwa HTTP i autoryzacji API Key."""

import pytest
from app.core.config import settings


def test_security_headers_present(client):
    """Weryfikuje obecność restrykcyjnych nagłówków bezpieczeństwa."""
    res = client.get("/health")
    assert res.status_code == 200
    assert res.headers["X-Content-Type-Options"] == "nosniff"
    assert res.headers["X-Frame-Options"] == "DENY"
    assert res.headers["Content-Security-Policy"] == "default-src 'none'; frame-ancestors 'none'"
    assert res.headers["Referrer-Policy"] == "no-referrer"


def test_hsts_header_when_enabled(client):
    """Weryfikuje nagłówek HSTS w trybie produkcyjnym HTTPS."""
    original = settings.ENABLE_HSTS
    try:
        settings.ENABLE_HSTS = True
        res = client.get("/health")
        assert "Strict-Transport-Security" in res.headers
        assert "max-age=31536000" in res.headers["Strict-Transport-Security"]
    finally:
        settings.ENABLE_HSTS = original


def test_api_key_unauthorized_when_configured(client, sample_valid_base64_jpeg):
    """Weryfikuje odrzucenie zapytania bez klucza, gdy API_KEY jest wymagany."""
    original_key = settings.API_KEY
    try:
        settings.API_KEY = "secret-test-token"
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

        # Bez klucza -> 401
        res = client.post("/v1/vision/describe", json=payload)
        assert res.status_code == 401
        data = res.json()
        assert data["error_code"] == "UNAUTHORIZED"
        assert "Brak autoryzacji" in data["tts_feedback_pl"]

        # Ze złym kluczem -> 401
        res_bad = client.post("/v1/vision/describe", json=payload, headers={"X-API-Key": "wrong"})
        assert res_bad.status_code == 401

        # Z poprawnym kluczem -> 200
        res_ok = client.post("/v1/vision/describe", json=payload, headers={"X-API-Key": "secret-test-token"})
        assert res_ok.status_code == 200
    finally:
        settings.API_KEY = original_key
