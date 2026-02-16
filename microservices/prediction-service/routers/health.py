from fastapi import APIRouter
from pydantic import BaseModel
from typing import Dict, Any
import time

router = APIRouter()

class HealthResponse(BaseModel):
    """Health check response model"""
    status: str
    timestamp: str
    uptime: float
    models_loaded: bool
    database_connected: bool

@router.get("", response_model=Dict[str, Any])
async def health_check():
    """
    Health check endpoint
    Returns service health status and model availability
    """
    from services.inference import models_loaded
    from config.database import db_pool
    
    return {
        "status": "healthy",
        "timestamp": time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime()),
        "uptime": time.process_time(),
        "models_loaded": models_loaded(),
        "database_connected": db_pool is not None and not db_pool._closed
    }
