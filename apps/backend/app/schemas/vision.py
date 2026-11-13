from enum import Enum
from typing import Literal
from pydantic import BaseModel, Field


class OperationalMode(str, Enum):
    """Tryb pracy asystenta wizyjnego."""

    spatial_safety = "spatial_safety"
    text_detail = "text_detail"


class ClientTelemetry(BaseModel):
    """Metryki sprzętowe zebrane przez klienta mobilnego w RAM."""

    capture_duration_ms: int = Field(..., ge=0, le=10000, description="Czas od tapnięcia do klatki w RAM")
    device_model: str = Field(..., min_length=1, max_length=100)
    os_version: str = Field(..., min_length=1, max_length=50)
    network_type: Literal["wifi", "cellular", "unknown"] = "unknown"


class VisionDescribeRequest(BaseModel):
    """Żądanie analizy wizyjnej wysyłane przez aplikację mobilną."""

    image_data: str = Field(..., min_length=100, description="Obraz JPEG w formacie Base64")
    mode: OperationalMode = Field(..., description="Tryb asysty: spatial_safety lub text_detail")
    user_locale: Literal["pl_PL"] = "pl_PL"
    client_telemetry: ClientTelemetry


class InferenceMetrics(BaseModel):
    """Metryki czasowe procesu inferencji AI."""

    vllm_ttft_ms: int = Field(..., ge=0, description="Czas wygenerowania pierwszego tokenu (TTFT)")
    vllm_generation_ms: int = Field(..., ge=0, description="Czas generowania pełnego opisu")
    server_total_duration_ms: int = Field(..., ge=0, description="Całkowity czas przetwarzania na serwerze")
    generated_tokens_count: int = Field(..., ge=0, description="Liczba wygenerowanych tokenów")


class VisionDescribeResponse(BaseModel):
    """Pomyślna odpowiedź audiodeskrypcji otoczenia."""

    narration: str = Field(..., min_length=5, description="Zwięzły opis słowny w języku polskim")
    priority_level: Literal["normal", "warning"] = "normal"
    mode: OperationalMode
    metrics: InferenceMetrics


class ProblemDetailsResponse(BaseModel):
    """Struktura błędu zgodna z RFC 7807 wzbogacona o syntezę mowy tts_feedback_pl."""

    type: str
    title: str
    status: int
    detail: str
    instance: str
    error_code: str
    tts_feedback_pl: str

