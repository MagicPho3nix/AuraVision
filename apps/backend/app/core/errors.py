from typing import Any
from fastapi import Request, status
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse


class ProblemDetailsException(Exception):
    """Wyjątek bazowy zgodny z RFC 7807 wzbogacony o syntezę mowy tts_feedback_pl."""

    def __init__(
        self,
        status_code: int,
        error_code: str,
        title: str,
        detail: str,
        tts_feedback_pl: str,
        type_uri: str = "about:blank",
    ):
        self.status_code = status_code
        self.error_code = error_code
        self.title = title
        self.detail = detail
        self.tts_feedback_pl = tts_feedback_pl
        self.type_uri = type_uri
        super().__init__(detail)


# Standardowe komunikaty zaradcze w języku polskim dla osób niewidomych
TTS_FEEDBACK_MESSAGES = {
    "LOW_LIGHT": (
        "Obraz jest zbyt ciemny lub obiektyw jest zasłonięty. "
        "Upewnij się, że aparat nie jest zakryty."
    ),
    "NETWORK_TIMEOUT": (
        "Przekroczono limit czasu oczekiwania na odpowiedź sztucznej inteligencji. "
        "Spróbuj ponownie."
    ),
    "SERVER_OVERLOAD": (
        "Serwer sztucznej inteligencji jest chwilowo przeciążony. "
        "Spróbuj ponownie za moment."
    ),
    "INVALID_PAYLOAD": (
        "Przesłano nieprawidłowy format danych obrazu. "
        "Spróbuj ponownie."
    ),
    "INTERNAL_AI_ERROR": (
        "Wystąpił wewnętrzny błąd podczas analizy obrazu. "
        "Spróbuj ponownie."
    ),
    "RATE_LIMIT_EXCEEDED": (
        "Wysyłasz zapytania zbyt szybko. "
        "Odczekaj chwilę przed kolejną próbą."
    ),
    "UNAUTHORIZED": (
        "Brak autoryzacji do korzystania z serwera asystenta. "
        "Skontaktuj się z administratorem."
    ),
}


async def problem_details_exception_handler(
    request: Request, exc: ProblemDetailsException
) -> JSONResponse:
    """Obsługa wyjątków domenowych RFC 7807."""
    payload: dict[str, Any] = {
        "type": exc.type_uri,
        "title": exc.title,
        "status": exc.status_code,
        "detail": exc.detail,
        "instance": request.url.path,
        "error_code": exc.error_code,
        "tts_feedback_pl": exc.tts_feedback_pl,
    }
    return JSONResponse(
        status_code=exc.status_code,
        content=payload,
        media_type="application/problem+json",
    )


async def validation_exception_handler(
    request: Request, exc: RequestValidationError
) -> JSONResponse:
    """Normalizacja błędów walidacji Pydantic do RFC 7807."""
    error_details = exc.errors()
    detail_msg = "; ".join(
        f"{'.'.join(str(loc) for loc in err.get('loc', []))}: {err.get('msg')}"
        for err in error_details
    )
    payload: dict[str, Any] = {
        "type": "https://auravision.app/errors/invalid-payload",
        "title": "Invalid Request Payload",
        "status": 422,
        "detail": detail_msg,
        "instance": request.url.path,
        "error_code": "INVALID_PAYLOAD",
        "tts_feedback_pl": TTS_FEEDBACK_MESSAGES["INVALID_PAYLOAD"],
    }
    return JSONResponse(
        status_code=422,
        content=payload,
        media_type="application/problem+json",
    )
