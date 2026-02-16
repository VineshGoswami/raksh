"""
Pydantic Schemas for River Morphology Service
"""

from pydantic import BaseModel, Field
from typing import List, Tuple, Optional
from datetime import datetime


class AnalysisRequest(BaseModel):
    river_name: str
    segment_id: str
    bounds: Tuple[float, float, float, float]  # (min_lon, min_lat, max_lon, max_lat)
    start_date: datetime
    end_date: datetime
    source: Optional[str] = 'mock'  # 'mock', 'sentinel', 'landsat'
    max_cloud_cover: Optional[float] = 20.0


class ErosionZoneResponse(BaseModel):
    polygon: dict  # GeoJSON
    area_sqm: float
    erosion_rate_m_per_year: float
    start_date: datetime
    end_date: datetime


class HotspotResponse(BaseModel):
    location: dict  # {'lon': float, 'lat': float}
    risk_score: float
    erosion_rate_m_per_year: float


class AnalysisResponse(BaseModel):
    river_name: str
    segment_id: str
    analysis_date: datetime
    total_erosion_sqm: float
    total_accretion_sqm: float
    net_change_sqm: float
    avg_migration_rate_m_per_year: float
    max_migration_rate_m_per_year: float
    num_time_periods: int
    erosion_zones: List[ErosionZoneResponse]
    hotspots: List[HotspotResponse]


class PredictionRequest(BaseModel):
    river_name: str
    segment_id: str
    forecast_months: int = Field(12, ge=6, le=12)
    bounds: Tuple[float, float, float, float]


class PredictionResponse(BaseModel):
    river_name: str
    segment_id: str
    predicted_boundary: dict  # GeoJSON
    prediction_date: datetime
    forecast_months: int
    confidence: float
    predicted_migration_distance_m: float
    affected_villages: List[dict]


class VillageRiskRequest(BaseModel):
    village_id: int
    river_segment_id: str


class VillageRiskResponse(BaseModel):
    village_id: int
    village_name: str
    risk_score: float
    risk_category: str
    distance_to_erosion_m: float
    affected_population: int
    recommendations: List[str]
