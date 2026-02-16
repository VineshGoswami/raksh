"""
Analysis Router for River Morphology Service
Endpoints for erosion detection and change analysis
"""

from fastapi import APIRouter, HTTPException, Query
from typing import List
from datetime import datetime
import sys
from pathlib import Path

# Add river-morphology to path
sys.path.append(str(Path(__file__).parent.parent.parent.parent / 'river-morphology'))

from schemas.river_morphology import (
    AnalysisRequest,
    AnalysisResponse,
    ErosionZoneResponse,
    HotspotResponse
)

router = APIRouter()

@router.post("/detect", response_model=AnalysisResponse)
async def detect_erosion(request: AnalysisRequest):
    """
    Detect erosion zones from satellite imagery analysis
    
    Process:
    1. Retrieve satellite images for time range
    2. Detect river boundaries
    3. Calculate erosion/accretion zones
    4. Identify hotspots
    """
    try:
        from adapters.satellite_adapter import SatelliteAdapterFactory
        from detection.boundary_detector import BoundaryDetector
        from analysis.change_detector import ChangeDetector
        from analysis.hotspot_analyzer import HotspotAnalyzer
        
        # Create satellite adapter
        adapter = SatelliteAdapterFactory.create_adapter(request.source or 'mock')
        
        # Get images
        images = adapter.get_images(
            bounds=request.bounds,
            start_date=request.start_date,
            end_date=request.end_date,
            max_cloud_cover=request.max_cloud_cover or 20.0
        )
        
        if not images:
            raise HTTPException(status_code=404, detail="No images found for specified parameters")
        
        # Detect boundaries
        detector = BoundaryDetector()
        boundaries = []
        
        for image in images:
            boundary_list = detector.detect_boundary(image)
            if boundary_list:
                boundaries.append(detector.merge_boundaries(boundary_list))
        
        if len(boundaries) < 2:
            raise HTTPException(status_code=400, detail="Need at least 2 time periods for change detection")
        
        # Detect changes
        change_detector = ChangeDetector()
        changes = change_detector.detect_time_series_changes(boundaries)
        
        # Get statistics
        stats = change_detector.get_erosion_statistics(changes)
        
        # Identify hotspots
        hotspot_analyzer = HotspotAnalyzer()
        hotspots = hotspot_analyzer.identify_hotspots(changes, num_hotspots=10)
        
        # Format response
        erosion_zones = [
            ErosionZoneResponse(
                polygon=change.erosion_polygon.__geo_interface__,
                area_sqm=change.erosion_area_sqm,
                erosion_rate_m_per_year=change.migration_rate_m_per_year,
                start_date=change.date1,
                end_date=change.date2
            )
            for change in changes
        ]
        
        hotspot_responses = [
            HotspotResponse(
                location={'lon': h.location.x, 'lat': h.location.y},
                risk_score=h.risk_score,
                erosion_rate_m_per_year=h.erosion_rate_m_per_year
            )
            for h in hotspots
        ]
        
        return AnalysisResponse(
            river_name=request.river_name,
            segment_id=request.segment_id,
            analysis_date=datetime.utcnow(),
            total_erosion_sqm=stats['total_erosion_sqm'],
            total_accretion_sqm=stats['total_accretion_sqm'],
            net_change_sqm=stats['net_change_sqm'],
            avg_migration_rate_m_per_year=stats['avg_migration_rate_m_per_year'],
            max_migration_rate_m_per_year=stats['max_migration_rate_m_per_year'],
            num_time_periods=stats['num_time_periods'],
            erosion_zones=erosion_zones,
            hotspots=hotspot_responses
        )
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/hotspots/{river_name}")
async def get_hotspots(
    river_name: str,
    limit: int = Query(10, ge=1, le=100)
):
    """
    Get erosion hotspots for a river
    
    TODO: Query from database
    """
    return {
        "river_name": river_name,
        "hotspots": [],
        "message": "Database integration pending"
    }
