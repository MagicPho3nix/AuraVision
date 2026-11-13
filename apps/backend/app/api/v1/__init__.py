from fastapi import APIRouter
from app.api.v1.endpoints.vision import router as vision_router

api_v1_router = APIRouter()
api_v1_router.include_router(vision_router, prefix="/vision", tags=["vision"])

