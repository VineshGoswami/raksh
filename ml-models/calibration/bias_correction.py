"""
Basin-Specific Bias Correction for Disaster Predictions
Corrects systematic prediction biases for each river basin/region

Design Rationale:
- Different basins have unique characteristics (geology, land use, infrastructure)
- Systematic biases emerge from these local factors
- Quantile mapping corrects distribution mismatch
- Per-basin calibration improves local accuracy
"""

import numpy as np
import pandas as pd
from scipy import interpolate
from sklearn.isotonic import IsotonicRegression
import joblib
import logging
from typing import Dict
from pathlib import Path

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)


class BasinBiasCorrector:
    """
    Basin-specific bias correction using quantile mapping
    """
    
    def __init__(self):
        self.basin_correctors = {}  # Dict of {basin_id: corrector}
        self.global_corrector = None  # Fallback for unknown basins
        
    def fit(
        self,
        predictions: np.ndarray,
        actuals: np.ndarray,
        basin_ids: np.ndarray
    ):
        """
        Fit bias correction models for each basin
        
        Args:
            predictions: Raw model predictions
            actuals: Actual observed values (0 or 1)
            basin_ids: Basin identifier for each sample
        """
        logger.info("Fitting basin-specific bias correctors...")
        
        # Fit global corrector (fallback)
        self.global_corrector = self._fit_single_corrector(predictions, actuals)
        logger.info("Global corrector fitted")
        
        # Fit per-basin correctors
        unique_basins = np.unique(basin_ids)
        
        for basin_id in unique_basins:
            mask = basin_ids == basin_id
            basin_preds = predictions[mask]
            basin_actuals = actuals[mask]
            
            if len(basin_preds) < 30:  # Minimum samples for reliable correction
                logger.warning(f"Basin {basin_id}: insufficient samples ({len(basin_preds)}), using global corrector")
                continue
            
            corrector = self._fit_single_corrector(basin_preds, basin_actuals)
            self.basin_correctors[basin_id] = corrector
            
            logger.info(f"Basin {basin_id}: corrector fitted on {len(basin_preds)} samples")
        
        logger.info(f"Fitted {len(self.basin_correctors)} basin-specific correctors")
    
    def _fit_single_corrector(
        self,
        predictions: np.ndarray,
        actuals: np.ndarray
    ) -> IsotonicRegression:
        """
        Fit isotonic regression for bias correction
        
        Isotonic regression ensures monotonicity:
        - Higher raw predictions → higher corrected predictions
        - Preserves ranking of predictions
        """
        corrector = IsotonicRegression(out_of_bounds='clip')
        corrector.fit(predictions, actuals)
        return corrector
    
    def transform(
        self,
        predictions: np.ndarray,
        basin_ids: np.ndarray
    ) -> np.ndarray:
        """
        Apply bias correction to predictions
        
        Args:
            predictions: Raw model predictions
            basin_ids: Basin identifier for each sample
            
        Returns:
            Corrected predictions
        """
        corrected = np.zeros_like(predictions)
        
        for i, (pred, basin_id) in enumerate(zip(predictions, basin_ids)):
            if basin_id in self.basin_correctors:
                corrector = self.basin_correctors[basin_id]
            else:
                corrector = self.global_corrector
            
            corrected[i] = corrector.predict([pred])[0]
        
        return corrected
    
    def save(self, path: str):
        """Save bias correctors"""
        Path(path).parent.mkdir(parents=True, exist_ok=True)
        
        joblib.dump({
            'basin_correctors': self.basin_correctors,
            'global_corrector': self.global_corrector
        }, path)
        
        logger.info(f"Bias correctors saved to {path}")
    
    def load(self, path: str):
        """Load bias correctors"""
        saved_data = joblib.load(path)
        self.basin_correctors = saved_data['basin_correctors']
        self.global_corrector = saved_data['global_corrector']
        
        logger.info(f"Bias correctors loaded from {path}")


# Example usage
if __name__ == '__main__':
    # Example: Fit bias correction
    # corrector = BasinBiasCorrector()
    # corrector.fit(predictions, actuals, basin_ids)
    # corrected_preds = corrector.transform(new_predictions, new_basin_ids)
    
    logger.info("Basin bias corrector ready")
