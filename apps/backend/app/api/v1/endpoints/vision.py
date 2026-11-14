import base64
from fastapi import APIRouter, Depends, Request, status
from app.core.config import settings
from app.core.errors import ProblemDetailsException, TTS_FEEDBACK_MESSAGES
from app.core.security import verify_api_key
from app.schemas.vision import (
    VisionDescribeRequest,
    VisionDescribeResponse,
)
from app.services.model_router import model_router

router = APIRouter()


@router.post(
    "/describe",
    response_model=VisionDescribeResponse,
    status_code=status.HTTP_200_OK,
    dependencies=[Depends(verify_api_key)],
    summary="Audiodeskrypcja otoczenia na podstawie klatki wizyjnej",
)
async def describe_scene(
    request: VisionDescribeRequest,
    http_request: Request,
) -> VisionDescribeResponse:
    """Odbiera klatkę JPEG w Base64 i zwraca zwięzłą audiodeskrypcję w języku polskim."""
    # 1. Walidacja Base64 in-memory (Zero-Disk Footprint)
    raw_base64 = request.image_data
    if "," in raw_base64 and raw_base64.startswith("data:"):
        raw_base64 = raw_base64.split(",", 1)[1]

    try:
        # Dekodowanie w buforze pamięci RAM bez zapisu na dysku
        decoded_bytes = base64.b64decode(raw_base64, validate=True)
        if len(decoded_bytes) < 50:
            raise ValueError("Klatka jest zbyt mała, aby stanowić poprawny plik graficzny.")
    except Exception as exc:
        raise ProblemDetailsException(
            status_code=status.HTTP_400_BAD_REQUEST,
            error_code="INVALID_PAYLOAD",
            title="Corrupted Base64 Image Payload",
            detail=f"Dekodowanie Base64 nie powiodło się: {exc}",
            tts_feedback_pl=TTS_FEEDBACK_MESSAGES["INVALID_PAYLOAD"],
            type_uri="https://auravision.app/errors/invalid-payload",
        ) from exc

    # 2. Dynamiczny dispatch do silnika vLLM (PagedAttention) lub Mock Providera
    response = await model_router.describe(request)

    # 3. Przekazanie metryk inferencji do middleware telemetrii (Server-Timing)
    http_request.state.vllm_ttft_ms = response.metrics.vllm_ttft_ms
    http_request.state.vllm_generation_ms = response.metrics.vllm_generation_ms

    return response

