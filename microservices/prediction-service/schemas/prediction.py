from pydantic import BaseModel, Field
from typing import Optional, List, Dict, Any
from datetime import datetime

class FloodPredictionRequest(BaseModel):
    """Request model for flood prediction"""
    latitude: float = Field(..., ge=-90, le=90, description="Latitude coordinate")
    longitude: float = Field(..., ge=-180, le=180, description="Longitude coordinate")
    rainfall: float = Field(..., ge=0, description="Rainfall in mm")
    soil_moisture: Optional[float] = Field(None, ge=0, le=100, description="Soil moisture percentage")
    elevation: Optional[float] = Field(None, description="Elevation in meters")
    river_distance: Optional[float] = Field(None, ge=0, description="Distance to nearest river in km")

class LandslidePredictionRequest(BaseModel):
    """Request model for landslide prediction"""
    latitude: float = Field(..., ge=-90, le=90, description="Latitude coordinate")
    longitude: float = Field(..., ge=-180, le=180, description="Longitude coordinate")
    slope: float = Field(..., ge=0, le=90, description="Slope angle in degrees")
    rainfall: float = Field(..., ge=0, description="Rainfall in mm")
    soil_type: Optional[str] = Field(None, description="Soil type classification")
    vegetation_cover: Optional[float] = Field(None, ge=0, le=100, description="Vegetation cover percentage")

class PredictionResponse(BaseModel):
    """Response model for predictions"""
    success: bool = True
    prediction_type: str
    risk_score: float = Field(..., ge=0, le=1, description="Risk score between 0 and 1")
    risk_level: str = Field(..., description="Risk level: low, medium, high, critical")
    confidence: float = Field(..., ge=0, le=1, description="Model confidence")
    location: Dict[str, float]
    timestamp: str
    model_version: str
    metadata: Optional[Dict[str, Any]] = None

class BatchPredictionRequest(BaseModel):
    """Request model for batch predictions"""
    prediction_type: str = Field(..., description="Type: flood or landslide")
    locations: List[Dict[str, Any]] = Field(..., min_items=1, max_items=100)

class ModelInfo(BaseModel):
    """Model information"""
    name: str
    version: str
    loaded: bool
    accuracy: Optional[float] = None
    last_trained: Optional[str] = None
