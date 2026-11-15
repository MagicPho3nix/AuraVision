import base64
from fastapi import APIRouter, Depends, Request
from app.core.errors import ProblemDetailsException, TTS_FEEDBACK_MESSAGES
from app.core.security import verify_api_key
from app.schemas.vision import (
    VisionDescribeRequest,
    VisionDescribeResponse,
)
from app.services.model_router import model_router

router = APIRouter()


def validate_and_decode_base64(raw_base64: str) -> bytes:
    """Dekoduje ciąg Base64 w pamięci RAM i weryfikuje minimalny rozmiar klatki."""
    if "," in raw_base64 and raw_base64.startswith("data:"):
        raw_base64 = raw_base64.split(",", 1)[1]

    try:
        decoded = base64.b64decode(raw_base64, validate=True)
        if len(decoded) < 50:
            raise ValueError("Klatka jest zbyt mała, aby stanowić poprawny plik graficzny.")
        return decoded
    except Exception as exc:
        raise ProblemDetailsException(
            status_code=400,
            error_code="INVALID_PAYLOAD",
            title="Corrupted Base64 Image Payload",
            detail=f"Dekodowanie Base64 nie powiodło się: {exc}",
            tts_feedback_pl=TTS_FEEDBACK_MESSAGES["INVALID_PAYLOAD"],
            type_uri="https://auravision.app/errors/invalid-payload",
        ) from exc


@router.post(
    "/describe",
    response_model=VisionDescribeResponse,
    status_code=200,
    dependencies=[Depends(verify_api_key)],
    summary="Audiodeskrypcja otoczenia na podstawie klatki wizyjnej",
)
async def describe_scene(
    request: VisionDescribeRequest,
    http_request: Request,
) -> VisionDescribeResponse:
    """Odbiera klatkę JPEG w Base64 i zwraca zwięzłą audiodeskrypcję w języku polskim."""
    validate_and_decode_base64(request.image_data)

    response = await model_router.describe(request)

    # Przekazanie metryk inferencji do nagłówka Server-Timing
    http_request.state.vllm_ttft_ms = response.metrics.vllm_ttft_ms
    http_request.state.vllm_generation_ms = response.metrics.vllm_generation_ms

    return response
