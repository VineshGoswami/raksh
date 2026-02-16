"""
Real Ensemble AI Inference Service
Integrates XGBoost, LSTM, and Random Forest models with calibration

This replaces the mock inference with production-grade ensemble predictions
"""

import sys
from pathlib import Path

# Add ml-models to path
ml_models_path = Path(__file__).parent.parent.parent / 'ml-models'
sys.path.append(str(ml_models_path))

import numpy as np
import pandas as pd
from typing import Dict, List
import asyncio
from datetime import datetime

from schemas.prediction import (
    FloodPredictionRequest,
    LandslidePredictionRequest,
    PredictionResponse,
    BatchPredictionRequest
)
from utils.logger import logger

# Import ensemble system
from ensemble.stacking import DisasterPredictionEnsemble
from calibration.bias_correction import BasinBiasCorrector
from calibration.confidence_calibration import ConfidenceCalibrator, ConfidenceEstimator

# Global model instances (loaded once at startup)
flood_ensemble = None
landslide_ensemble = None
flood_bias_corrector = None
landslide_bias_corrector = None
flood_calibrator = None
landslide_calibrator = None


def load_models():
    """
    Load all ensemble models at service startup
    Called once when the service starts
    """
    global flood_ensemble, landslide_ensemble
    global flood_bias_corrector, landslide_bias_corrector
    global flood_calibrator, landslide_calibrator
    
    logger.info("Loading ensemble AI models...")
    
    models_dir = Path(__file__).parent.parent.parent / 'ml-models' / 'models'
    
    try:
        # Load flood ensemble
        flood_ensemble = DisasterPredictionEnsemble()
        flood_ensemble.load_models(
            xgboost_path=str(models_dir / 'xgboost' / 'flood_model.json'),
            lstm_path=str(models_dir / 'lstm' / 'flood_model.pth'),
            rf_path=str(models_dir / 'random_forest' / 'flood_model.pkl'),
            stacker_path=str(models_dir / 'ensemble' / 'flood_stacker.pkl')
        )
        
        # Load landslide ensemble
        landslide_ensemble = DisasterPredictionEnsemble()
        landslide_ensemble.load_models(
            xgboost_path=str(models_dir / 'xgboost' / 'landslide_model.json'),
            lstm_path=str(models_dir / 'lstm' / 'landslide_model.pth'),
            rf_path=str(models_dir / 'random_forest' / 'landslide_model.pkl'),
            stacker_path=str(models_dir / 'ensemble' / 'landslide_stacker.pkl')
        )
        
        # Load calibration models
        calibration_dir = models_dir / 'calibration'
        
        flood_bias_corrector = BasinBiasCorrector()
        flood_bias_corrector.load(str(calibration_dir / 'flood_bias_corrector.pkl'))
        
        landslide_bias_corrector = BasinBiasCorrector()
        landslide_bias_corrector.load(str(calibration_dir / 'landslide_bias_corrector.pkl'))
        
        flood_calibrator = ConfidenceCalibrator()
        flood_calibrator.load(str(calibration_dir / 'flood_calibrator.pkl'))
        
        landslide_calibrator = ConfidenceCalibrator()
        landslide_calibrator.load(str(calibration_dir / 'landslide_calibrator.pkl'))
        
        logger.info("✅ All ensemble models loaded successfully")
        
    except FileNotFoundError as e:
        logger.warning(f"Model files not found: {e}")
        logger.warning("Using mock predictions until models are trained")
        # Models remain None, will use mock predictions
    except Exception as e:
        logger.error(f"Error loading models: {e}", exc_info=True)
        logger.warning("Falling back to mock predictions")


async def predict_flood(request: FloodPredictionRequest) -> PredictionResponse:
    """
    Predict flood risk using ensemble AI models
    
    Args:
        request: Flood prediction request with location and conditions
        
    Returns:
        Prediction response with probability, confidence, and risk category
    """
    
    if flood_ensemble is None:
        # Fallback to mock prediction if models not loaded
        return _mock_flood_prediction(request)
    
    try:
        # Prepare features from request
        features = _prepare_flood_features(request)
        
        # Get ensemble prediction
        prediction = flood_ensemble.predict_single(features)
        
        # Apply basin bias correction
        if flood_bias_corrector and hasattr(request, 'basin_id'):
            corrected_prob = flood_bias_corrector.transform(
                np.array([prediction['probability']]),
                np.array([request.basin_id])
            )[0]
            prediction['probability'] = float(corrected_prob)
        
        # Apply confidence calibration
        if flood_calibrator:
            calibrated_prob = flood_calibrator.transform(
                np.array([prediction['probability']])
            )[0]
            prediction['probability'] = float(calibrated_prob)
        
        # Re-categorize risk after calibration
        prediction['risk_category'] = flood_ensemble._categorize_risk(prediction['probability'])
        
        return PredictionResponse(
            disaster_type='flood',
            probability=prediction['probability'],
            confidence=prediction['confidence'],
            risk_category=prediction['risk_category'],
            forecast_horizon_hours=48,
            prediction_timestamp=datetime.utcnow().isoformat() + 'Z',
            model_predictions=prediction.get('model_predictions', {}),
            metadata={
                'latitude': request.latitude,
                'longitude': request.longitude,
                'rainfall_mm': getattr(request, 'rainfall', None),
                'water_level_m': getattr(request, 'water_level', None)
            }
        )
        
    except Exception as e:
        logger.error(f"Flood prediction error: {e}", exc_info=True)
        return _mock_flood_prediction(request)


async def predict_landslide(request: LandslidePredictionRequest) -> PredictionResponse:
    """
    Predict landslide risk using ensemble AI models
    
    Args:
        request: Landslide prediction request with location and conditions
        
    Returns:
        Prediction response with probability, confidence, and risk category
    """
    
    if landslide_ensemble is None:
        return _mock_landslide_prediction(request)
    
    try:
        # Prepare features from request
        features = _prepare_landslide_features(request)
        
        # Get ensemble prediction
        prediction = landslide_ensemble.predict_single(features)
        
        # Apply basin bias correction
        if landslide_bias_corrector and hasattr(request, 'region_id'):
            corrected_prob = landslide_bias_corrector.transform(
                np.array([prediction['probability']]),
                np.array([request.region_id])
            )[0]
            prediction['probability'] = float(corrected_prob)
        
        # Apply confidence calibration
        if landslide_calibrator:
            calibrated_prob = landslide_calibrator.transform(
                np.array([prediction['probability']])
            )[0]
            prediction['probability'] = float(calibrated_prob)
        
        prediction['risk_category'] = landslide_ensemble._categorize_risk(prediction['probability'])
        
        return PredictionResponse(
            disaster_type='landslide',
            probability=prediction['probability'],
            confidence=prediction['confidence'],
            risk_category=prediction['risk_category'],
            forecast_horizon_hours=48,
            prediction_timestamp=datetime.utcnow().isoformat() + 'Z',
            model_predictions=prediction.get('model_predictions', {}),
            metadata={
                'latitude': request.latitude,
                'longitude': request.longitude,
                'slope_degrees': getattr(request, 'slope', None),
                'rainfall_mm': getattr(request, 'rainfall', None)
            }
        )
        
    except Exception as e:
        logger.error(f"Landslide prediction error: {e}", exc_info=True)
        return _mock_landslide_prediction(request)


async def batch_predict(request: BatchPredictionRequest) -> List[PredictionResponse]:
    """
    Run batch predictions for multiple locations
    """
    results = []
    
    for location in request.locations:
        if request.disaster_type == 'flood':
            flood_req = FloodPredictionRequest(**location)
            result = await predict_flood(flood_req)
        else:
            landslide_req = LandslidePredictionRequest(**location)
            result = await predict_landslide(landslide_req)
        
        results.append(result)
    
    return results


def _prepare_flood_features(request: FloodPredictionRequest) -> pd.Series:
    """
    Prepare feature vector for flood prediction
    
    In production, this would:
    1. Query database for historical data
    2. Run feature engineering pipeline
    3. Return complete feature vector
    
    For now, use request fields directly
    """
    features = {
        'latitude': request.latitude,
        'longitude': request.longitude,
        'water_level_m': getattr(request, 'water_level', 0),
        'rainfall_mm': getattr(request, 'rainfall', 0),
        'discharge_cumecs': getattr(request, 'discharge', 0),
        # Add more features as needed
    }
    
    return pd.Series(features)


def _prepare_landslide_features(request: LandslidePredictionRequest) -> pd.Series:
    """Prepare feature vector for landslide prediction"""
    features = {
        'latitude': request.latitude,
        'longitude': request.longitude,
        'slope_degrees': getattr(request, 'slope', 0),
        'rainfall_mm': getattr(request, 'rainfall', 0),
        'elevation_m': getattr(request, 'elevation', 0),
        # Add more features as needed
    }
    
    return pd.Series(features)


def _mock_flood_prediction(request: FloodPredictionRequest) -> PredictionResponse:
    """Mock flood prediction (fallback when models not loaded)"""
    # Simple heuristic based on rainfall
    rainfall = getattr(request, 'rainfall', 0)
    probability = min(0.95, rainfall / 100)  # Normalize by 100mm
    
    return PredictionResponse(
        disaster_type='flood',
        probability=probability,
        confidence=0.75,
        risk_category='HIGH' if probability > 0.5 else 'MODERATE',
        forecast_horizon_hours=48,
        prediction_timestamp=datetime.utcnow().isoformat() + 'Z',
        model_predictions={},
        metadata={'mode': 'mock'}
    )


def _mock_landslide_prediction(request: LandslidePredictionRequest) -> PredictionResponse:
    """Mock landslide prediction (fallback when models not loaded)"""
    slope = getattr(request, 'slope', 0)
    rainfall = getattr(request, 'rainfall', 0)
    
    # Simple heuristic
    probability = min(0.95, (slope / 45) * 0.5 + (rainfall / 100) * 0.5)
    
    return PredictionResponse(
        disaster_type='landslide',
        probability=probability,
        confidence=0.75,
        risk_category='HIGH' if probability > 0.5 else 'MODERATE',
        forecast_horizon_hours=48,
        prediction_timestamp=datetime.utcnow().isoformat() + 'Z',
        model_predictions={},
        metadata={'mode': 'mock'}
    )
