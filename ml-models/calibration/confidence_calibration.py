"""
Confidence Calibration for Disaster Predictions
Ensures predicted probabilities match observed frequencies

Design Rationale:
- Raw model probabilities are often miscalibrated
- Platt scaling / isotonic regression improves calibration
- Reliability diagrams validate calibration quality
- Calibrated probabilities enable better decision-making
"""

import numpy as np
import pandas as pd
from sklearn.calibration import CalibratedClassifierCV
from sklearn.isotonic import IsotonicRegression
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import brier_score_loss
import matplotlib.pyplot as plt
import joblib
import logging
from typing import Tuple
from pathlib import Path

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)


class ConfidenceCalibrator:
    """
    Confidence calibration using Platt scaling or isotonic regression
    """
    
    def __init__(self, method: str = 'isotonic'):
        """
        Args:
            method: 'platt' (logistic) or 'isotonic' (isotonic regression)
        """
        self.method = method
        self.calibrator = None
        
    def fit(
        self,
        predictions: np.ndarray,
        actuals: np.ndarray
    ):
        """
        Fit calibration model
        
        Args:
            predictions: Raw model predictions (probabilities)
            actuals: Actual binary labels (0 or 1)
        """
        logger.info(f"Fitting {self.method} calibration...")
        
        if self.method == 'platt':
            # Platt scaling (logistic regression)
            self.calibrator = LogisticRegression()
            self.calibrator.fit(predictions.reshape(-1, 1), actuals)
            
        elif self.method == 'isotonic':
            # Isotonic regression
            self.calibrator = IsotonicRegression(out_of_bounds='clip')
            self.calibrator.fit(predictions, actuals)
        
        # Evaluate calibration
        calibrated_preds = self.transform(predictions)
        
        brier_before = brier_score_loss(actuals, predictions)
        brier_after = brier_score_loss(actuals, calibrated_preds)
        
        logger.info(f"Brier score before calibration: {brier_before:.4f}")
        logger.info(f"Brier score after calibration: {brier_after:.4f}")
        logger.info(f"Improvement: {(brier_before - brier_after):.4f}")
    
    def transform(self, predictions: np.ndarray) -> np.ndarray:
        """
        Apply calibration to predictions
        
        Args:
            predictions: Raw model predictions
            
        Returns:
            Calibrated predictions
        """
        if self.calibrator is None:
            raise ValueError("Calibrator not fitted yet")
        
        if self.method == 'platt':
            return self.calibrator.predict_proba(predictions.reshape(-1, 1))[:, 1]
        elif self.method == 'isotonic':
            return self.calibrator.predict(predictions)
    
    def plot_reliability_diagram(
        self,
        predictions: np.ndarray,
        actuals: np.ndarray,
        n_bins: int = 10,
        save_path: str = None
    ):
        """
        Plot reliability diagram (calibration curve)
        
        Shows how well predicted probabilities match observed frequencies
        Perfect calibration = diagonal line
        """
        # Bin predictions
        bins = np.linspace(0, 1, n_bins + 1)
        bin_centers = (bins[:-1] + bins[1:]) / 2
        
        bin_counts = np.zeros(n_bins)
        bin_true_freq = np.zeros(n_bins)
        
        for i in range(n_bins):
            mask = (predictions >= bins[i]) & (predictions < bins[i+1])
            bin_counts[i] = np.sum(mask)
            if bin_counts[i] > 0:
                bin_true_freq[i] = np.mean(actuals[mask])
        
        # Plot
        plt.figure(figsize=(8, 6))
        plt.plot([0, 1], [0, 1], 'k--', label='Perfect calibration')
        plt.plot(bin_centers, bin_true_freq, 'o-', label='Model')
        plt.xlabel('Predicted probability')
        plt.ylabel('Observed frequency')
        plt.title('Reliability Diagram')
        plt.legend()
        plt.grid(True, alpha=0.3)
        
        if save_path:
            plt.savefig(save_path, dpi=150, bbox_inches='tight')
            logger.info(f"Reliability diagram saved to {save_path}")
        else:
            plt.show()
        
        plt.close()
    
    def save(self, path: str):
        """Save calibrator"""
        Path(path).parent.mkdir(parents=True, exist_ok=True)
        
        joblib.dump({
            'calibrator': self.calibrator,
            'method': self.method
        }, path)
        
        logger.info(f"Calibrator saved to {path}")
    
    def load(self, path: str):
        """Load calibrator"""
        saved_data = joblib.load(path)
        self.calibrator = saved_data['calibrator']
        self.method = saved_data['method']
        
        logger.info(f"Calibrator loaded from {path}")


class ConfidenceEstimator:
    """
    Estimate prediction confidence based on model agreement
    """
    
    @staticmethod
    def calculate_confidence(
        model_predictions: dict,
        method: str = 'std'
    ) -> np.ndarray:
        """
        Calculate confidence scores
        
        Args:
            model_predictions: Dict of {model_name: predictions}
            method: 'std' (standard deviation) or 'range'
            
        Returns:
            Confidence scores (0-1, higher = more confident)
        """
        preds_array = np.array(list(model_predictions.values()))
        
        if method == 'std':
            # Confidence = 1 - normalized std
            # High agreement (low std) = high confidence
            std = np.std(preds_array, axis=0)
            confidence = 1.0 - (std / 0.5)  # Normalize by max possible std (0.5)
            
        elif method == 'range':
            # Confidence = 1 - (max - min)
            pred_range = np.max(preds_array, axis=0) - np.min(preds_array, axis=0)
            confidence = 1.0 - pred_range
        
        # Clamp to [0, 1]
        confidence = np.clip(confidence, 0, 1)
        
        return confidence
    
    @staticmethod
    def categorize_confidence(confidence: float) -> str:
        """Categorize confidence level"""
        if confidence > 0.9:
            return 'VERY_HIGH'
        elif confidence > 0.75:
            return 'HIGH'
        elif confidence > 0.5:
            return 'MODERATE'
        elif confidence > 0.25:
            return 'LOW'
        else:
            return 'VERY_LOW'


# Example usage
if __name__ == '__main__':
    # Example: Calibrate predictions
    # calibrator = ConfidenceCalibrator(method='isotonic')
    # calibrator.fit(predictions, actuals)
    # calibrated_preds = calibrator.transform(new_predictions)
    # calibrator.plot_reliability_diagram(predictions, actuals)
    
    logger.info("Confidence calibrator ready")
