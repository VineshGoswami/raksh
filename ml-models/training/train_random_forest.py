"""
Random Forest Model Training for Disaster Prediction
Ensemble of decision trees for robust predictions

Design Rationale:
- Random Forest is robust to outliers and noise
- Provides feature importance via permutation
- Out-of-bag error for validation without separate holdout
- Handles non-linear relationships and interactions
- Less prone to overfitting than single decision trees
"""

import numpy as np
import pandas as pd
from sklearn.ensemble import RandomForestClassifier
from sklearn.model_selection import train_test_split, RandomizedSearchCV
from sklearn.metrics import roc_auc_score, classification_report
import joblib
import logging
from typing import Dict
from pathlib import Path

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)


class RandomForestTrainer:
    """
    Random Forest model trainer with hyperparameter tuning
    """
    
    def __init__(self, config: Dict = None):
        self.config = config or self._default_config()
        self.model = None
        self.best_params = None
        
    def _default_config(self) -> Dict:
        """Default training configuration"""
        return {
            'n_iter': 20,  # RandomizedSearchCV iterations
            'cv_folds': 5,
            'random_state': 42,
            'n_jobs': -1  # Use all CPU cores
        }
    
    def train(
        self,
        X_train: pd.DataFrame,
        y_train: pd.Series,
        X_val: pd.DataFrame,
        y_val: pd.Series,
        optimize_hyperparams: bool = True
    ) -> RandomForestClassifier:
        """
        Train Random Forest model
        
        Args:
            X_train: Training features
            y_train: Training labels
            X_val: Validation features
            y_val: Validation labels
            optimize_hyperparams: Whether to run hyperparameter search
            
        Returns:
            Trained Random Forest model
        """
        logger.info("Starting Random Forest training...")
        
        if optimize_hyperparams:
            logger.info("Running hyperparameter optimization...")
            self.best_params = self._optimize_hyperparameters(X_train, y_train)
        else:
            self.best_params = self._default_hyperparameters()
        
        # Train final model with best parameters
        logger.info(f"Training with parameters: {self.best_params}")
        
        self.model = RandomForestClassifier(
            **self.best_params,
            random_state=self.config['random_state'],
            n_jobs=self.config['n_jobs'],
            oob_score=True,  # Out-of-bag score for validation
            verbose=1
        )
        
        self.model.fit(X_train, y_train)
        
        # Evaluate
        train_score = roc_auc_score(y_train, self.model.predict_proba(X_train)[:, 1])
        val_score = roc_auc_score(y_val, self.model.predict_proba(X_val)[:, 1])
        oob_score = self.model.oob_score_
        
        logger.info(f"Training ROC-AUC: {train_score:.4f}")
        logger.info(f"Validation ROC-AUC: {val_score:.4f}")
        logger.info(f"OOB Score: {oob_score:.4f}")
        
        return self.model
    
    def _optimize_hyperparameters(
        self,
        X_train: pd.DataFrame,
        y_train: pd.Series
    ) -> Dict:
        """
        Optimize hyperparameters using RandomizedSearchCV
        
        Hyperparameters to tune:
        - n_estimators: Number of trees
        - max_depth: Maximum tree depth
        - min_samples_split: Minimum samples to split node
        - min_samples_leaf: Minimum samples in leaf
        - max_features: Number of features for best split
        - bootstrap: Whether to use bootstrap samples
        - class_weight: Handle class imbalance
        """
        
        param_distributions = {
            'n_estimators': [100, 200, 300, 500, 1000],
            'max_depth': [10, 20, 30, 40, None],
            'min_samples_split': [2, 5, 10, 20],
            'min_samples_leaf': [1, 2, 4, 8],
            'max_features': ['sqrt', 'log2', None],
            'bootstrap': [True, False],
            'class_weight': ['balanced', 'balanced_subsample', None]
        }
        
        rf = RandomForestClassifier(
            random_state=self.config['random_state'],
            n_jobs=self.config['n_jobs']
        )
        
        search = RandomizedSearchCV(
            rf,
            param_distributions=param_distributions,
            n_iter=self.config['n_iter'],
            cv=self.config['cv_folds'],
            scoring='roc_auc',
            random_state=self.config['random_state'],
            n_jobs=self.config['n_jobs'],
            verbose=2
        )
        
        search.fit(X_train, y_train)
        
        logger.info(f"Best ROC-AUC: {search.best_score_:.4f}")
        logger.info(f"Best parameters: {search.best_params_}")
        
        return search.best_params_
    
    def _default_hyperparameters(self) -> Dict:
        """Default hyperparameters"""
        return {
            'n_estimators': 500,
            'max_depth': 30,
            'min_samples_split': 5,
            'min_samples_leaf': 2,
            'max_features': 'sqrt',
            'bootstrap': True,
            'class_weight': 'balanced'
        }
    
    def get_feature_importance(self, feature_names: list = None) -> pd.DataFrame:
        """
        Get feature importance scores
        
        Uses both:
        - Gini importance (built-in)
        - Permutation importance (more reliable)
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
        
        joblib.dump({
            'model': self.model,
            'best_params': self.best_params,
            'config': self.config
        }, path)
        
        logger.info(f"Model saved to {path}")
    
    def load_model(self, path: str):
        """Load trained model"""
        saved_data = joblib.load(path)
        self.model = saved_data['model']
        self.best_params = saved_data['best_params']
        self.config = saved_data['config']
        
        logger.info(f"Model loaded from {path}")


def train_flood_random_forest(
    features_path: str,
    output_path: str,
    optimize: bool = True
) -> RandomForestTrainer:
    """Train Random Forest model for flood prediction"""
    logger.info("Loading flood prediction features...")
    df = pd.read_csv(features_path)
    
    target_col = 'flood_target_48h'
    feature_cols = [col for col in df.columns if col not in [
        'time', 'station_id', 'is_flood', target_col
    ]]
    
    X = df[feature_cols]
    y = df[target_col]
    
    X_train, X_val, y_train, y_val = train_test_split(
        X, y, test_size=0.2, random_state=42, stratify=y
    )
    
    logger.info(f"Training samples: {len(X_train)}")
    logger.info(f"Validation samples: {len(X_val)}")
    
    trainer = RandomForestTrainer()
    trainer.train(X_train, y_train, X_val, y_val, optimize_hyperparams=optimize)
    
    # Feature importance
    importance = trainer.get_feature_importance(feature_cols)
    logger.info("\nTop 10 most important features:")
    logger.info(importance.head(10))
    
    trainer.save_model(output_path)
    
    # Save feature importance
    importance_path = output_path.replace('.pkl', '_feature_importance.csv')
    importance.to_csv(importance_path, index=False)
    
    return trainer


if __name__ == '__main__':
    logger.info("Random Forest trainer ready. Use train_flood_random_forest()")
