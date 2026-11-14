"""Dynamiczny router żądań inferencyjnych AI.

Odpowiada za kierowanie zapytań do silnika vLLM z PagedAttention (lokalnego lub chmurowego)
bądź dostawcy syntetycznego (Mock Provider) w zależności od konfiguracji i dostępności GPU.
"""

from app.core.config import settings
from app.schemas.vision import VisionDescribeRequest, VisionDescribeResponse
from app.services.mock_provider import mock_vision_provider
from app.services.vllm_engine import vllm_engine_client


class ModelRouter:
    """Router żądań inferencji wielomodalnej."""

    def __init__(self) -> None:
        self.mock_provider = mock_vision_provider
        self.vllm_client = vllm_engine_client

    async def describe(self, request: VisionDescribeRequest) -> VisionDescribeResponse:
        """Kieruje żądanie audiodeskrypcji do odpowiedniego dostawcy AI."""
        if settings.MOCK_AI_RESPONSE:
            return await self.mock_provider.generate_description(request)

        # W trybie produkcyjnym/GPU kierujemy do vLLM z PagedAttention
        return await self.vllm_client.generate_description(request)


model_router = ModelRouter()

