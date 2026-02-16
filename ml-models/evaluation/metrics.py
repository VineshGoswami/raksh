"""
Comprehensive Evaluation Metrics for Disaster Prediction Models

Metrics:
- ROC-AUC: Overall discrimination ability
- Precision-Recall: Performance on imbalanced data
- Confusion Matrix: True/false positives/negatives
- Brier Score: Probability calibration quality
- F1 Score: Harmonic mean of precision/recall
- Lead Time Analysis: Accuracy vs forecast horizon
"""

import numpy as np
import pandas as pd
from sklearn.metrics import (
    roc_auc_score, roc_curve,
    precision_recall_curve, average_precision_score,
    confusion_matrix, classification_report,
    brier_score_loss, f1_score
)
import matplotlib.pyplot as plt
import seaborn as sns
import logging
from typing import Dict, Tuple
from pathlib import Path

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)


class ModelEvaluator:
    """
    Comprehensive model evaluation with multiple metrics
    """
    
    def __init__(self):
        self.metrics = {}
        
    def evaluate(
        self,
        y_true: np.ndarray,
        y_pred_proba: np.ndarray,
        threshold: float = 0.5
    ) -> Dict:
        """
        Compute all evaluation metrics
        
        Args:
            y_true: True binary labels
            y_pred_proba: Predicted probabilities
            threshold: Classification threshold
            
        Returns:
            Dict of metrics
        """
        logger.info("Computing evaluation metrics...")
        
        # Binary predictions
        y_pred = (y_pred_proba >= threshold).astype(int)
        
        # ROC-AUC
        roc_auc = roc_auc_score(y_true, y_pred_proba)
        
        # Precision-Recall
        precision, recall, _ = precision_recall_curve(y_true, y_pred_proba)
        avg_precision = average_precision_score(y_true, y_pred_proba)
        
        # Confusion Matrix
        cm = confusion_matrix(y_true, y_pred)
        tn, fp, fn, tp = cm.ravel()
        
        # F1 Score
        f1 = f1_score(y_true, y_pred)
        
        # Brier Score
        brier = brier_score_loss(y_true, y_pred_proba)
        
        # Derived metrics
        sensitivity = tp / (tp + fn) if (tp + fn) > 0 else 0  # Recall
        specificity = tn / (tn + fp) if (tn + fp) > 0 else 0
        ppv = tp / (tp + fp) if (tp + fp) > 0 else 0  # Precision
        npv = tn / (tn + fn) if (tn + fn) > 0 else 0
        
        self.metrics = {
            'roc_auc': roc_auc,
            'avg_precision': avg_precision,
            'f1_score': f1,
            'brier_score': brier,
            'confusion_matrix': cm,
            'true_positives': int(tp),
            'true_negatives': int(tn),
            'false_positives': int(fp),
            'false_negatives': int(fn),
            'sensitivity': sensitivity,  # True positive rate
            'specificity': specificity,  # True negative rate
            'precision': ppv,  # Positive predictive value
            'npv': npv,  # Negative predictive value
            'threshold': threshold
        }
        
        # Log metrics
        logger.info(f"ROC-AUC: {roc_auc:.4f}")
        logger.info(f"Average Precision: {avg_precision:.4f}")
        logger.info(f"F1 Score: {f1:.4f}")
        logger.info(f"Brier Score: {brier:.4f}")
        logger.info(f"Sensitivity (Recall): {sensitivity:.4f}")
        logger.info(f"Specificity: {specificity:.4f}")
        logger.info(f"Precision: {ppv:.4f}")
        
        return self.metrics
    
    def plot_roc_curve(
        self,
        y_true: np.ndarray,
        y_pred_proba: np.ndarray,
        save_path: str = None
    ):
        """Plot ROC curve"""
        fpr, tpr, thresholds = roc_curve(y_true, y_pred_proba)
        roc_auc = roc_auc_score(y_true, y_pred_proba)
        
        plt.figure(figsize=(8, 6))
        plt.plot(fpr, tpr, label=f'ROC curve (AUC = {roc_auc:.3f})')
        plt.plot([0, 1], [0, 1], 'k--', label='Random classifier')
        plt.xlabel('False Positive Rate')
        plt.ylabel('True Positive Rate')
        plt.title('ROC Curve')
        plt.legend()
        plt.grid(True, alpha=0.3)
        
        if save_path:
            plt.savefig(save_path, dpi=150, bbox_inches='tight')
            logger.info(f"ROC curve saved to {save_path}")
        else:
            plt.show()
        
        plt.close()
    
    def plot_precision_recall_curve(
        self,
        y_true: np.ndarray,
        y_pred_proba: np.ndarray,
        save_path: str = None
    ):
        """Plot Precision-Recall curve"""
        precision, recall, thresholds = precision_recall_curve(y_true, y_pred_proba)
        avg_precision = average_precision_score(y_true, y_pred_proba)
        
        plt.figure(figsize=(8, 6))
        plt.plot(recall, precision, label=f'PR curve (AP = {avg_precision:.3f})')
        plt.xlabel('Recall')
        plt.ylabel('Precision')
        plt.title('Precision-Recall Curve')
        plt.legend()
        plt.grid(True, alpha=0.3)
        
        if save_path:
            plt.savefig(save_path, dpi=150, bbox_inches='tight')
            logger.info(f"PR curve saved to {save_path}")
        else:
            plt.show()
        
        plt.close()
    
    def plot_confusion_matrix(
        self,
        y_true: np.ndarray,
        y_pred: np.ndarray,
        save_path: str = None
    ):
        """Plot confusion matrix heatmap"""
        cm = confusion_matrix(y_true, y_pred)
        
        plt.figure(figsize=(8, 6))
        sns.heatmap(
            cm,
            annot=True,
            fmt='d',
            cmap='Blues',
            xticklabels=['No Disaster', 'Disaster'],
            yticklabels=['No Disaster', 'Disaster']
        )
        plt.xlabel('Predicted')
        plt.ylabel('Actual')
        plt.title('Confusion Matrix')
        
        if save_path:
            plt.savefig(save_path, dpi=150, bbox_inches='tight')
            logger.info(f"Confusion matrix saved to {save_path}")
        else:
            plt.show()
        
        plt.close()
    
    def generate_report(
        self,
        y_true: np.ndarray,
        y_pred_proba: np.ndarray,
        output_dir: str,
        model_name: str = 'model'
    ):
        """
        Generate comprehensive evaluation report
        
        Creates:
        - Metrics summary (JSON)
        - ROC curve
        - Precision-Recall curve
        - Confusion matrix
        """
        output_path = Path(output_dir)
        output_path.mkdir(parents=True, exist_ok=True)
        
        logger.info(f"Generating evaluation report for {model_name}...")
        
        # Compute metrics
        metrics = self.evaluate(y_true, y_pred_proba)
        
        # Save metrics as JSON
        import json
        metrics_serializable = {
            k: v.tolist() if isinstance(v, np.ndarray) else v
            for k, v in metrics.items()
        }
        
        with open(output_path / f'{model_name}_metrics.json', 'w') as f:
            json.dump(metrics_serializable, f, indent=2)
        
        # Generate plots
        self.plot_roc_curve(
            y_true, y_pred_proba,
            save_path=str(output_path / f'{model_name}_roc_curve.png')
        )
        
        self.plot_precision_recall_curve(
            y_true, y_pred_proba,
            save_path=str(output_path / f'{model_name}_pr_curve.png')
        )
        
        y_pred = (y_pred_proba >= 0.5).astype(int)
        self.plot_confusion_matrix(
            y_true, y_pred,
            save_path=str(output_path / f'{model_name}_confusion_matrix.png')
        )
        
        logger.info(f"Evaluation report saved to {output_dir}")
        
        return metrics


# Example usage
if __name__ == '__main__':
    logger.info("Model evaluator ready")
