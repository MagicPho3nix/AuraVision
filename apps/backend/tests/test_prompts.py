"""Testy jednostkowe promptów systemowych i PromptBuildera"""

import pytest
from app.prompts.spatial_safety import (
    SYSTEM_PROMPT_SPATIAL_SAFETY,
    USER_INSTRUCTION_SPATIAL_SAFETY,
)
from app.prompts.text_inspection import (
    SYSTEM_PROMPT_TEXT_DETAIL,
    USER_INSTRUCTION_TEXT_DETAIL,
)
from app.schemas.vision import OperationalMode, VisionDescribeRequest
from app.services.prompt_builder import PromptBuilder, prompt_builder


@pytest.fixture
def sample_request(sample_valid_base64_jpeg: str) -> VisionDescribeRequest:
    return VisionDescribeRequest(
        image_data=sample_valid_base64_jpeg,
        mode=OperationalMode.spatial_safety,
        user_locale="pl_PL",
        client_telemetry={
            "capture_duration_ms": 85,
            "device_model": "Pixel 8",
            "os_version": "Android 14",
            "network_type": "wifi",
        },
    )


def test_spatial_safety_prompt_rules():
    """Weryfikuje reguły antyhalucynacyjne i priorytetyzację w prompcie przestrzennym."""
    prompt = SYSTEM_PROMPT_SPATIAL_SAFETY

    # Zakaz formułek wstępnych
    assert "ZAKAZ FORMUŁEK WSTĘPNYCH" in prompt
    assert "Widzę" in prompt
    assert "Na zdjęciu" in prompt

    # 3-stopniowa hierarchia zagrożeń
    assert "Podłoże i stopnie" in prompt
    assert "Przeszkody i wolna droga" in prompt
    assert "Wysokość głowy" in prompt

    # Limit zdań i język polski
    assert "2-3" in prompt
    assert "języku polskim" in prompt
    assert "ZERO HALUCYNACJI" in prompt


def test_text_inspection_prompt_rules():
    """Weryfikuje zasady dosłowności i brak formułek w prompcie czytania tekstu."""
    prompt = SYSTEM_PROMPT_TEXT_DETAIL

    assert "ZAKAZ FORMUŁEK WSTĘPNYCH" in prompt
    assert "WIERNOŚĆ TREŚCI" in prompt
    assert "STATUS CZYTELNOŚCI" in prompt
    assert "ZERO ZGADYWANIA" in prompt
    assert "2-3" in prompt


def test_prompt_builder_returns_correct_prompts():
    """Sprawdza wybór promptu systemowego w zależności od trybu."""
    spatial_prompt = prompt_builder.get_system_prompt(OperationalMode.spatial_safety)
    assert spatial_prompt == SYSTEM_PROMPT_SPATIAL_SAFETY

    text_prompt = prompt_builder.get_system_prompt(OperationalMode.text_detail)
    assert text_prompt == SYSTEM_PROMPT_TEXT_DETAIL


def test_prompt_builder_returns_correct_instructions():
    """Sprawdza instrukcje użytkownika dla każdego trybu."""
    spatial_instruction = prompt_builder.get_user_instruction(OperationalMode.spatial_safety)
    assert spatial_instruction == USER_INSTRUCTION_SPATIAL_SAFETY

    text_instruction = prompt_builder.get_user_instruction(OperationalMode.text_detail)
    assert text_instruction == USER_INSTRUCTION_TEXT_DETAIL


def test_prompt_builder_constructs_chat_messages(sample_request: VisionDescribeRequest):
    """Weryfikuje poprawną strukturę multimodalną wiadomości dla vLLM."""
    messages = prompt_builder.build_chat_messages(sample_request)

    assert len(messages) == 2
    assert messages[0]["role"] == "system"
    assert messages[0]["content"] == SYSTEM_PROMPT_SPATIAL_SAFETY

    user_msg = messages[1]
    assert user_msg["role"] == "user"
    assert len(user_msg["content"]) == 2

    text_part = user_msg["content"][0]
    assert text_part["type"] == "text"
    assert text_part["text"] == USER_INSTRUCTION_SPATIAL_SAFETY

    image_part = user_msg["content"][1]
    assert image_part["type"] == "image_url"
    assert image_part["image_url"]["url"].startswith("data:image/jpeg;base64,")


def test_prompt_builder_text_mode_messages(sample_request: VisionDescribeRequest):
    """Weryfikuje strukturę wiadomości dla trybu czytania tekstu."""
    sample_request.mode = OperationalMode.text_detail
    messages = prompt_builder.build_chat_messages(sample_request)

    assert messages[0]["content"] == SYSTEM_PROMPT_TEXT_DETAIL
    assert messages[1]["content"][0]["text"] == USER_INSTRUCTION_TEXT_DETAIL
