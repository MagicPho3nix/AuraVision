"""Inżynieria promptów dla modeli wizyjnych AuraVision."""

from app.prompts.templates import (
    SYSTEM_PROMPT_SPATIAL_SAFETY,
    SYSTEM_PROMPT_TEXT_DETAIL,
)
from app.schemas.vision import OperationalMode


def get_system_prompt(mode: OperationalMode) -> str:
    """Zwraca dedykowany prompt systemowy w zależności od trybu asysty."""
    if mode == OperationalMode.text_detail:
        return SYSTEM_PROMPT_TEXT_DETAIL
    return SYSTEM_PROMPT_SPATIAL_SAFETY


__all__ = [
    "SYSTEM_PROMPT_SPATIAL_SAFETY",
    "SYSTEM_PROMPT_TEXT_DETAIL",
    "get_system_prompt",
]

