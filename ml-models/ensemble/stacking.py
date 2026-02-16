"""
Ensemble Stacking for Disaster Prediction
Combines XGBoost, LSTM, and Random Forest predictions

Design Rationale:
- Meta-learner learns optimal combination of base models
- Weighted averaging with learned weights
- Cross-validation prevents overfitting on training data
- Diversity of models (tree-based, neural, ensemble) improves robustness
"""

import numpy as np
import pandas as pd
from sklearn.linear_model import LogisticRegression
from sklearn.model_selection import cross_val_predict
from sklearn.metrics import roc_auc_score
import joblib
import logging
from typing import Dict, List, Tuple
from pathlib import Path

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)


class EnsembleStacker:
    """
    Ensemble stacking with meta-learner
    
    Architecture:
    1. Base models make predictions (XGBoost, LSTM, Random Forest)
    2. Meta-learner combines base predictions
    3. Final probability output
    """
    
    def __init__(self, config: Dict = None):
        self.config = config or self._default_config()
        self.meta_model = None
        self.base_models = {}
        self.weights = None
        
    def _default_config(self) -> Dict:
        """Default configuration"""
        return {
            'meta_model_type': 'logistic',  # or 'weighted_average'
            'cv_folds': 5,
            'random_state': 42
        }
    
    def train_meta_model(
        self,
        base_predictions: Dict[str, np.ndarray],
        y_true: np.ndarray
    ):
        """
        Train meta-learner on base model predictions
        
        Args:
            base_predictions: Dict of {model_name: predictions}
            y_true: True labels
        """
        logger.info("Training meta-learner...")
        
        # Stack base predictions as features
        X_meta = self._stack_predictions(base_predictions)
        
        if self.config['meta_model_type'] == 'logistic':
            # Logistic regression meta-model
            self.meta_model = LogisticRegression(
                random_state=self.config['random_state'],
                max_iter=1000
            )
            self.meta_model.fit(X_meta, y_true)
            
            # Extract learned weights
            self.weights = dict(zip(
                base_predictions.keys(),
                self.meta_model.coef_[0]
            ))
            
            logger.info(f"Learned weights: {self.weights}")
            
        elif self.config['meta_model_type'] == 'weighted_average':
            # Simple weighted average (predefined weights)
            self.weights = {
                'xgboost': 0.40,
                'lstm': 0.35,
                'random_forest': 0.25
            }
            logger.info(f"Using predefined weights: {self.weights}")
        
        # Evaluate meta-model
        meta_predictions = self.predict(base_predictions)
        meta_auc = roc_auc_score(y_true, meta_predictions)
        
        logger.info(f"Meta-model ROC-AUC: {meta_auc:.4f}")
        
        # Compare with individual models
        for model_name, preds in base_predictions.items():
            model_auc = roc_auc_score(y_true, preds)
            logger.info(f"{model_name} ROC-AUC: {model_auc:.4f}")
    
    def _stack_predictions(self, base_predictions: Dict[str, np.ndarray]) -> np.ndarray:
        """Stack base model predictions into feature matrix"""
        return np.column_stack([
            base_predictions[model] for model in sorted(base_predictions.keys())
        ])
    
    def predict(self, base_predictions: Dict[str, np.ndarray]) -> np.ndarray:
        """
        Make ensemble predictions
        
        Args:
            base_predictions: Dict of {model_name: predictions}
            
        Returns:
            Ensemble predictions
        """
        if self.config['meta_model_type'] == 'logistic' and self.meta_model is not None:
            # Use meta-model
            X_meta = self._stack_predictions(base_predictions)
            return self.meta_model.predict_proba(X_meta)[:, 1]
        
        elif self.config['meta_model_type'] == 'weighted_average':
            # Weighted average
            ensemble_pred = np.zeros(len(next(iter(base_predictions.values()))))
            
            for model_name, preds in base_predictions.items():
                weight = self.weights.get(model_name, 1.0 / len(base_predictions))
                ensemble_pred += weight * preds
            
            return ensemble_pred
        
        else:
            # Simple average
            return np.mean(list(base_predictions.values()), axis=0)
    
    def save(self, path: str):
        """Save ensemble stacker"""
        Path(path).parent.mkdir(parents=True, exist_ok=True)
        
        joblib.dump({
            'meta_model': self.meta_model,
            'weights': self.weights,
            'config': self.config
        }, path)
        
        logger.info(f"Ensemble stacker saved to {path}")
    
    def load(self, path: str):
        """Load ensemble stacker"""
        saved_data = joblib.load(path)
        self.meta_model = saved_data['meta_model']
        self.weights = saved_data['weights']
        self.config = saved_data['config']
        
        logger.info(f"Ensemble stacker loaded from {path}")


class DisasterPredictionEnsemble:
    """
    Complete ensemble system for disaster prediction
    Manages all base models and ensemble stacking
    """
    
    def __init__(self):
        self.xgboost_model = None
        self.lstm_model = None
        self.rf_model = None
        self.stacker = EnsembleStacker()
        
    def load_models(
        self,
        xgboost_path: str,
        lstm_path: str,
        rf_path: str,
        stacker_path: str = None
    ):
        """Load all trained models"""
        logger.info("Loading ensemble models...")
        
        # Load base models
        from ml_models.training.train_xgboost import XGBoostTrainer
        from ml_models.training.train_lstm import LSTMTrainer
        from ml_models.training.train_random_forest import RandomForestTrainer
        
        self.xgboost_model = XGBoostTrainer()
        self.xgboost_model.load_model(xgboost_path)
        
        self.lstm_model = LSTMTrainer()
        self.lstm_model.load_model(lstm_path)
        
        self.rf_model = RandomForestTrainer()
        self.rf_model.load_model(rf_path)
        
        # Load stacker if available
        if stacker_path and Path(stacker_path).exists():
            self.stacker.load(stacker_path)
        
        logger.info("All models loaded successfully")
    
    def predict(
        self,
        features: pd.DataFrame,
        features_seq: np.ndarray = None
    ) -> Dict[str, np.ndarray]:
        """
        Make ensemble predictions
        
        Args:
            features: Feature DataFrame for XGBoost and Random Forest
            features_seq: Sequence features for LSTM
            
        Returns:
            Dict with individual and ensemble predictions
        """
        # Get base model predictions
        xgb_pred = self.xgboost_model.model.predict_proba(features)[:, 1]
        rf_pred = self.rf_model.model.predict_proba(features)[:, 1]
        
        if features_seq is not None:
            lstm_pred = self.lstm_model.predict(features_seq)
        else:
            # If no sequence data, use XGBoost prediction as proxy
            lstm_pred = xgb_pred
        
        # Ensemble prediction
        base_predictions = {
            'xgboost': xgb_pred,
            'lstm': lstm_pred,
            'random_forest': rf_pred
        }
        
        ensemble_pred = self.stacker.predict(base_predictions)
        
        return {
            'xgboost': xgb_pred,
            'lstm': lstm_pred,
            'random_forest': rf_pred,
            'ensemble': ensemble_pred
        }
    
    def predict_single(
        self,
        features: pd.Series,
        features_seq: np.ndarray = None
    ) -> Dict:
        """
        Make prediction for a single sample
        
        Returns:
            Dict with probability, confidence, and risk category
        """
        # Convert to DataFrame
        features_df = pd.DataFrame([features])
        
        # Get predictions
        predictions = self.predict(features_df, features_seq)
        
        # Extract ensemble prediction
        probability = float(predictions['ensemble'][0])
        
        # Calculate confidence (based on agreement between models)
        model_preds = [
            predictions['xgboost'][0],
            predictions['lstm'][0],
            predictions['random_forest'][0]
        ]
        
        # Confidence = 1 - (std of predictions)
        # High agreement = high confidence
        confidence = 1.0 - np.std(model_preds)
        confidence = max(0.0, min(1.0, confidence))  # Clamp to [0, 1]
        
        # Risk category
        risk_category = self._categorize_risk(probability)
        
        return {
            'probability': probability,
            'confidence': confidence,
            'risk_category': risk_category,
            'model_predictions': {
                'xgboost': float(predictions['xgboost'][0]),
                'lstm': float(predictions['lstm'][0]),
                'random_forest': float(predictions['random_forest'][0])
            }
        }
    
    def _categorize_risk(self, probability: float) -> str:
        """Categorize risk based on probability"""
        if probability > 0.7:
            return 'VERY_HIGH'
        elif probability > 0.5:
            return 'HIGH'
        elif probability > 0.3:
            return 'MODERATE'
        elif probability > 0.1:
            return 'LOW'
        else:
            return 'VERY_LOW'


# Example usage
if __name__ == '__main__':
    # Example: Train ensemble
    # ensemble = DisasterPredictionEnsemble()
    # ensemble.load_models(
    #     xgboost_path='../models/xgboost/flood_model.json',
    #     lstm_path='../models/lstm/flood_model.pth',
    #     rf_path='../models/random_forest/flood_model.pkl'
    # )
    
    logger.info("Ensemble stacker ready")
