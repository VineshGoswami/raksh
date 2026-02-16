from fastapi import APIRouter, HTTPException, Request
from typing import Dict, Any, List
import time

from schemas.prediction import (
    FloodPredictionRequest,
    LandslidePredictionRequest,
    PredictionResponse,
    BatchPredictionRequest
)
from services.inference import predict_flood, predict_landslide, batch_predict
from services.cache import get_cached_prediction, cache_prediction
from utils.logger import logger

router = APIRouter()

@router.post("/flood", response_model=PredictionResponse)
async def flood_prediction(request: FloodPredictionRequest, req: Request):
    """
    Predict flood risk for given location and conditions
    Uses cached results if available
    """
    start_time = time.time()
    correlation_id = getattr(req.state, "correlation_id", "N/A")
    
    try:
        # Check cache first
        cache_key = f"flood:{request.latitude}:{request.longitude}:{request.rainfall}"
        cached_result = await get_cached_prediction(cache_key)
        
        if cached_result:
            logger.info(f"Cache hit for flood prediction", extra={"correlation_id": correlation_id})
            return cached_result
        
        # Run prediction
        logger.info(f"Running flood prediction", extra={
            "correlation_id": correlation_id,
            "latitude": request.latitude,
            "longitude": request.longitude
        })
        
        result = await predict_flood(request)
        
        # Cache result
        await cache_prediction(cache_key, result)
        
        execution_time = (time.time() - start_time) * 1000
        logger.info(f"Flood prediction completed in {execution_time:.2f}ms", extra={
            "correlation_id": correlation_id
        })
        
        return result
        
    except Exception as e:
        logger.error(f"Flood prediction failed: {e}", exc_info=True, extra={
            "correlation_id": correlation_id
        })
        raise HTTPException(status_code=500, detail=str(e))

@router.post("/landslide", response_model=PredictionResponse)
async def landslide_prediction(request: LandslidePredictionRequest, req: Request):
    """
    Predict landslide risk for given location and conditions
    Uses cached results if available
    """
    start_time = time.time()
    correlation_id = getattr(req.state, "correlation_id", "N/A")
    
    try:
        # Check cache first
        cache_key = f"landslide:{request.latitude}:{request.longitude}:{request.slope}"
        cached_result = await get_cached_prediction(cache_key)
        
        if cached_result:
            logger.info(f"Cache hit for landslide prediction", extra={"correlation_id": correlation_id})
            return cached_result
        
        # Run prediction
        logger.info(f"Running landslide prediction", extra={
            "correlation_id": correlation_id,
            "latitude": request.latitude,
            "longitude": request.longitude
        })
        
        result = await predict_landslide(request)
        
        # Cache result
        await cache_prediction(cache_key, result)
        
        execution_time = (time.time() - start_time) * 1000
        logger.info(f"Landslide prediction completed in {execution_time:.2f}ms", extra={
            "correlation_id": correlation_id
        })
        
        return result
        
    except Exception as e:
        logger.error(f"Landslide prediction failed: {e}", exc_info=True, extra={
            "correlation_id": correlation_id
        })
        raise HTTPException(status_code=500, detail=str(e))

@router.post("/batch", response_model=List[PredictionResponse])
async def batch_predictions(request: BatchPredictionRequest, req: Request):
    """
    Run batch predictions for multiple locations
    """
    start_time = time.time()
    correlation_id = getattr(req.state, "correlation_id", "N/A")
    
    try:
        logger.info(f"Running batch prediction for {len(request.locations)} locations", extra={
            "correlation_id": correlation_id
        })
        
        results = await batch_predict(request)
        
        execution_time = (time.time() - start_time) * 1000
        logger.info(f"Batch prediction completed in {execution_time:.2f}ms", extra={
            "correlation_id": correlation_id
        })
        
        return results
        
    except Exception as e:
        logger.error(f"Batch prediction failed: {e}", exc_info=True, extra={
            "correlation_id": correlation_id
        })
        raise HTTPException(status_code=500, detail=str(e))

@router.get("/current")
async def get_current_predictions(req: Request):
    """
    Get current active predictions for all monitored regions
    """
    correlation_id = getattr(req.state, "correlation_id", "N/A")
    
    try:
        # TODO: Implement logic to fetch current predictions from database
        # For now, return mock data
        return {
            "success": True,
            "predictions": [
                {
                    "region": "Tehri Garhwal",
                    "flood_risk": 0.75,
                    "landslide_risk": 0.62,
                    "timestamp": time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime())
                }
            ]
        }
        
    except Exception as e:
        logger.error(f"Failed to fetch current predictions: {e}", exc_info=True, extra={
            "correlation_id": correlation_id
        })
        raise HTTPException(status_code=500, detail=str(e))
