"""
XGBoost Model Training for Disaster Prediction
Gradient boosting for non-linear relationships and feature interactions

Design Rationale:
- XGBoost excels at tabular data with complex non-linear patterns
- Handles missing values natively
- Provides feature importance for interpretability
- Fast training with GPU support
"""

import numpy as np
import pandas as pd
import xgboost as xgb
from sklearn.model_selection import train_test_split, cross_val_score
from sklearn.metrics import roc_auc_score, precision_recall_curve, confusion_matrix
import optuna
import joblib
import logging
from typing import Dict, Tuple
from pathlib import Path

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)


class XGBoostTrainer:
    """
    XGBoost model trainer with hyperparameter optimization
    """
    
    def __init__(self, config: Dict = None):
        self.config = config or self._default_config()
        self.model = None
        self.best_params = None
        
    def _default_config(self) -> Dict:
        """Default training configuration"""
        return {
            'objective': 'binary:logistic',  # Binary classification
            'eval_metric': 'auc',
            'n_trials': 50,  # Optuna trials
            'cv_folds': 5,
            'early_stopping_rounds': 50,
            'random_state': 42,
            'use_gpu': False  # Set to True if GPU available
        }
    
    def train(
        self,
        X_train: pd.DataFrame,
        y_train: pd.Series,
        X_val: pd.DataFrame,
        y_val: pd.Series,
        optimize_hyperparams: bool = True
    ) -> xgb.XGBClassifier:
        """
        Train XGBoost model with optional hyperparameter optimization
        
        Args:
            X_train: Training features
            y_train: Training labels
            X_val: Validation features
            y_val: Validation labels
            optimize_hyperparams: Whether to run Optuna optimization
            
        Returns:
            Trained XGBoost model
        """
        logger.info("Starting XGBoost training...")
        
        if optimize_hyperparams:
            logger.info("Running hyperparameter optimization...")
            self.best_params = self._optimize_hyperparameters(
                X_train, y_train, X_val, y_val
            )
        else:
            self.best_params = self._default_hyperparameters()
        
        # Train final model with best parameters
        logger.info(f"Training with parameters: {self.best_params}")
        
        self.model = xgb.XGBClassifier(
            **self.best_params,
            random_state=self.config['random_state'],
            tree_method='gpu_hist' if self.config['use_gpu'] else 'hist',
            eval_metric=self.config['eval_metric']
        )
        
        # Train with early stopping
        self.model.fit(
            X_train, y_train,
            eval_set=[(X_val, y_val)],
            early_stopping_rounds=self.config['early_stopping_rounds'],
            verbose=True
        )
        
        # Evaluate
        train_score = roc_auc_score(y_train, self.model.predict_proba(X_train)[:, 1])
        val_score = roc_auc_score(y_val, self.model.predict_proba(X_val)[:, 1])
        
        logger.info(f"Training ROC-AUC: {train_score:.4f}")
        logger.info(f"Validation ROC-AUC: {val_score:.4f}")
        
        return self.model
    
    def _optimize_hyperparameters(
        self,
        X_train: pd.DataFrame,
        y_train: pd.Series,
        X_val: pd.DataFrame,
        y_val: pd.Series
    ) -> Dict:
        """
        Optimize hyperparameters using Optuna
        
        Hyperparameters to tune:
        - max_depth: Tree depth (controls overfitting)
        - learning_rate: Step size shrinkage
        - n_estimators: Number of boosting rounds
        - min_child_weight: Minimum sum of instance weight in child
        - subsample: Fraction of samples for each tree
        - colsample_bytree: Fraction of features for each tree
        - gamma: Minimum loss reduction for split
        - reg_alpha: L1 regularization
        - reg_lambda: L2 regularization
        """
        
        def objective(trial):
            params = {
                'max_depth': trial.suggest_int('max_depth', 3, 10),
                'learning_rate': trial.suggest_float('learning_rate', 0.01, 0.3, log=True),
                'n_estimators': trial.suggest_int('n_estimators', 100, 1000),
                'min_child_weight': trial.suggest_int('min_child_weight', 1, 10),
                'subsample': trial.suggest_float('subsample', 0.6, 1.0),
                'colsample_bytree': trial.suggest_float('colsample_bytree', 0.6, 1.0),
                'gamma': trial.suggest_float('gamma', 0, 5),
                'reg_alpha': trial.suggest_float('reg_alpha', 0, 10),
                'reg_lambda': trial.suggest_float('reg_lambda', 0, 10),
            }
            
            model = xgb.XGBClassifier(
                **params,
                random_state=self.config['random_state'],
                tree_method='gpu_hist' if self.config['use_gpu'] else 'hist',
                eval_metric=self.config['eval_metric']
            )
            
            model.fit(
                X_train, y_train,
                eval_set=[(X_val, y_val)],
                early_stopping_rounds=self.config['early_stopping_rounds'],
                verbose=False
            )
            
            y_pred_proba = model.predict_proba(X_val)[:, 1]
            score = roc_auc_score(y_val, y_pred_proba)
            
            return score
        
        study = optuna.create_study(direction='maximize')
        study.optimize(objective, n_trials=self.config['n_trials'], show_progress_bar=True)
        
        logger.info(f"Best ROC-AUC: {study.best_value:.4f}")
        logger.info(f"Best parameters: {study.best_params}")
        
        return study.best_params
    
    def _default_hyperparameters(self) -> Dict:
        """Default hyperparameters (reasonable starting point)"""
        return {
            'max_depth': 6,
            'learning_rate': 0.1,
            'n_estimators': 500,
            'min_child_weight': 3,
            'subsample': 0.8,
            'colsample_bytree': 0.8,
            'gamma': 0,
            'reg_alpha': 0,
            'reg_lambda': 1,
        }
    
    def get_feature_importance(self, feature_names: list = None) -> pd.DataFrame:
        """
        Get feature importance scores
        
        Returns:
            DataFrame with feature names and importance scores
        """
        if self.model is None:
            raise ValueError("Model not trained yet")
        
        importance = self.model.feature_importances_
        
        if feature_names is None:
            feature_names = [f'feature_{i}' for i in range(len(importance))]
        
        importance_df = pd.DataFrame({
            'feature': feature_names,
            'importance': importance
        }).sort_values('importance', ascending=False)
        
        return importance_df
    
    def save_model(self, path: str):
        """Save trained model"""
        if self.model is None:
            raise ValueError("Model not trained yet")
        
        Path(path).parent.mkdir(parents=True, exist_ok=True)
        
        # Save model
        self.model.save_model(path)
        
        # Save parameters separately
        params_path = path.replace('.json', '_params.pkl')
        joblib.dump({
            'best_params': self.best_params,
            'config': self.config
        }, params_path)
        
        logger.info(f"Model saved to {path}")
    
    def load_model(self, path: str):
        """Load trained model"""
        self.model = xgb.XGBClassifier()
        self.model.load_model(path)
        
        # Load parameters
        params_path = path.replace('.json', '_params.pkl')
        saved_data = joblib.load(params_path)
        self.best_params = saved_data['best_params']
        self.config = saved_data['config']
        
        logger.info(f"Model loaded from {path}")


def train_flood_xgboost(
    features_path: str,
    output_path: str,
    optimize: bool = True
) -> XGBoostTrainer:
    """
    Train XGBoost model for flood prediction
    
    Args:
        features_path: Path to engineered features CSV
        output_path: Path to save trained model
        optimize: Whether to optimize hyperparameters
        
    Returns:
        Trained XGBoostTrainer instance
    """
    logger.info("Loading flood prediction features...")
    df = pd.read_csv(features_path)
    
    # Separate features and target
    target_col = 'flood_target_48h'
    feature_cols = [col for col in df.columns if col not in [
        'time', 'station_id', 'is_flood', target_col
    ]]
    
    X = df[feature_cols]
    y = df[target_col]
    
    # Train/validation split
    X_train, X_val, y_train, y_val = train_test_split(
        X, y, test_size=0.2, random_state=42, stratify=y
    )
    
    logger.info(f"Training samples: {len(X_train)}")
    logger.info(f"Validation samples: {len(X_val)}")
    logger.info(f"Positive class ratio: {y_train.mean():.3f}")
    
    # Train model
    trainer = XGBoostTrainer()
    trainer.train(X_train, y_train, X_val, y_val, optimize_hyperparams=optimize)
    
    # Feature importance
    importance = trainer.get_feature_importance(feature_cols)
    logger.info("\nTop 10 most important features:")
    logger.info(importance.head(10))
    
    # Save model
    trainer.save_model(output_path)
    
    # Save feature importance
    importance_path = output_path.replace('.json', '_feature_importance.csv')
    importance.to_csv(importance_path, index=False)
    
    return trainer


def train_landslide_xgboost(
    features_path: str,
    output_path: str,
    optimize: bool = True
) -> XGBoostTrainer:
    """
    Train XGBoost model for landslide prediction
    Similar to flood training but with landslide-specific features
    """
    logger.info("Loading landslide prediction features...")
    df = pd.read_csv(features_path)
    
    target_col = 'landslide_target_48h'
    feature_cols = [col for col in df.columns if col not in [
        'time', 'location_id', target_col
    ]]
    
    X = df[feature_cols]
    y = df[target_col]
    
    X_train, X_val, y_train, y_val = train_test_split(
        X, y, test_size=0.2, random_state=42, stratify=y
    )
    
    trainer = XGBoostTrainer()
    trainer.train(X_train, y_train, X_val, y_val, optimize_hyperparams=optimize)
    
    trainer.save_model(output_path)
    
    return trainer


if __name__ == '__main__':
    # Example usage
    # train_flood_xgboost(
    #     features_path='../data/processed/flood_features.csv',
    #     output_path='../models/xgboost/flood_model.json',
    #     optimize=True
    # )
    
    logger.info("XGBoost trainer ready. Use train_flood_xgboost() or train_landslide_xgboost()")
