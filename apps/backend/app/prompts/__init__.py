"""Moduł promptów systemowych i szablonów asysty wizyjnej."""

from app.prompts.spatial_safety import (
    SYSTEM_PROMPT_SPATIAL_SAFETY,
    USER_INSTRUCTION_SPATIAL_SAFETY,
)
from app.prompts.text_inspection import (
    SYSTEM_PROMPT_TEXT_DETAIL,
    USER_INSTRUCTION_TEXT_DETAIL,
)
from app.schemas.vision import OperationalMode


def get_system_prompt(mode: OperationalMode) -> str:
    """Zwraca dedykowany prompt systemowy dla danego trybu asysty."""
    if mode == OperationalMode.text_detail:
        return SYSTEM_PROMPT_TEXT_DETAIL
    return SYSTEM_PROMPT_SPATIAL_SAFETY


__all__ = [
    "SYSTEM_PROMPT_SPATIAL_SAFETY",
    "USER_INSTRUCTION_SPATIAL_SAFETY",
    "SYSTEM_PROMPT_TEXT_DETAIL",
    "USER_INSTRUCTION_TEXT_DETAIL",
    "get_system_prompt",
]
