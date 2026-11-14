"""Testy middleware telemetrii czasowej i nagłówków Server-Timing."""


def test_telemetry_headers_on_health_endpoint(client):
    """Weryfikuje nagłówki X-Request-ID i Server-Timing dla endpointu health."""
    res = client.get("/health")
    assert res.status_code == 200
    assert "X-Request-ID" in res.headers
    assert res.headers["X-Request-ID"].startswith("req_")
    assert "Server-Timing" in res.headers
    assert "total;dur=" in res.headers["Server-Timing"]


def test_telemetry_preserves_client_request_id(client):
    """Weryfikuje zachowanie identyfikatora żądania nadanego przez klienta."""
    custom_id = "client-req-999888"
    res = client.get("/health", headers={"X-Request-ID": custom_id})
    assert res.status_code == 200
    assert res.headers["X-Request-ID"] == custom_id


def test_telemetry_includes_vllm_metrics_on_describe(client, sample_valid_base64_jpeg):
    """Weryfikuje dołączenie metryk inferencji vllm_ttft i vllm_gen do Server-Timing."""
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

    res = client.post("/v1/vision/describe", json=payload)
    assert res.status_code == 200
    timing_header = res.headers.get("Server-Timing", "")
    assert "total;dur=" in timing_header
    assert "vllm_ttft;dur=" in timing_header
    assert "vllm_gen;dur=" in timing_header
