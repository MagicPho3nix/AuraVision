import base64
import pytest
from fastapi.testclient import TestClient
from app.core.config import settings
from app.main import app


@pytest.fixture(autouse=True)
def enable_mock_mode():
    """Wymusza tryb Mock Provider na czas testów jednostkowych."""
    original = settings.MOCK_AI_RESPONSE
    original_latency = settings.MOCK_LATENCY_MS
    settings.MOCK_AI_RESPONSE = True
    settings.MOCK_LATENCY_MS = 5  # błyskawiczne wykonanie testów
    yield
    settings.MOCK_AI_RESPONSE = original
    settings.MOCK_LATENCY_MS = original_latency


@pytest.fixture
def client():
    """Oficjalny klient testowy FastAPI."""
    with TestClient(app) as test_client:
        yield test_client


@pytest.fixture
def sample_valid_base64_jpeg() -> str:
    """Generuje poprawny syntetyczny ciąg Base64 imitujący kadr JPEG."""
    fake_jpeg_bytes = b"\xff\xd8\xff\xe0" + b"\x00" * 150 + b"\xff\xd9"
    return base64.b64encode(fake_jpeg_bytes).decode("ascii")
