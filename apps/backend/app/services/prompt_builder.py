"""Budowanie promptów i ładunków wiadomości dla modeli multimodalnych."""

from typing import Any
from app.prompts.spatial_safety import (
    SYSTEM_PROMPT_SPATIAL_SAFETY,
    USER_INSTRUCTION_SPATIAL_SAFETY,
)
from app.prompts.text_inspection import (
    SYSTEM_PROMPT_TEXT_DETAIL,
    USER_INSTRUCTION_TEXT_DETAIL,
)
from app.schemas.vision import OperationalMode, VisionDescribeRequest


class PromptBuilder:
    """Buduje ustrukturyzowane prompty systemowe i wiadomości multimodalne."""

    @staticmethod
    def get_system_prompt(mode: OperationalMode) -> str:
        """Zwraca restrykcyjny prompt systemowy dla danego trybu operacyjnego."""
        if mode == OperationalMode.text_detail:
            return SYSTEM_PROMPT_TEXT_DETAIL
        return SYSTEM_PROMPT_SPATIAL_SAFETY

    @staticmethod
    def get_user_instruction(mode: OperationalMode) -> str:
        """Zwraca instrukcję użytkownika dopasowaną do trybu."""
        if mode == OperationalMode.text_detail:
            return USER_INSTRUCTION_TEXT_DETAIL
        return USER_INSTRUCTION_SPATIAL_SAFETY

    @classmethod
    def build_chat_messages(cls, request: VisionDescribeRequest) -> list[dict[str, Any]]:
        """Tworzy pełną listę wiadomości chat completions z promptem i obrazem."""
        system_content = cls.get_system_prompt(request.mode)
        user_text = cls.get_user_instruction(request.mode)
        image_url = f"data:image/jpeg;base64,{request.image_data}"

        return [
            {"role": "system", "content": system_content},
            {
                "role": "user",
                "content": [
                    {"type": "text", "text": user_text},
                    {"type": "image_url", "image_url": {"url": image_url}},
                ],
            },
        ]


prompt_builder = PromptBuilder()
