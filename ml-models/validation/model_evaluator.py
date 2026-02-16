"""
Model Validation Analytics
Comprehensive evaluation suite with visualizations

Features:
- ROC curve with AUC
- Precision-Recall curve
- Confusion matrix heatmap
- Accuracy vs CWC baseline comparison
- False positive reduction chart
- 48h forecast accuracy timeline
- PDF report generation
"""

import numpy as np
import matplotlib.pyplot as plt
import seaborn as sns
from typing import Dict, List, Tuple
import logging
from pathlib import Path

try:
    from sklearn.metrics import (
        roc_curve, auc, precision_recall_curve,
        confusion_matrix, accuracy_score,
        precision_score, recall_score, f1_score,
        brier_score_loss
    )
    SKLEARN_AVAILABLE = True
except ImportError:
    SKLEARN_AVAILABLE = False
    logging.warning("scikit-learn not available")

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)


class ModelEvaluator:
    """
    Evaluate ML model performance with comprehensive metrics
    """
    
    def __init__(self, output_dir: str = './validation_output'):
        self.output_dir = Path(output_dir)
        self.output_dir.mkdir(parents=True, exist_ok=True)
        
        # Set style
        plt.style.use('seaborn-v0_8-darkgrid')
        sns.set_palette("husl")
        
    def evaluate_model(
        self,
        y_true: np.ndarray,
        y_pred: np.ndarray,
        y_pred_proba: np.ndarray,
        model_name: str = 'Ensemble Model'
    ) -> Dict:
        """
        Comprehensive model evaluation
        
        Args:
            y_true: True labels (0/1)
            y_pred: Predicted labels (0/1)
            y_pred_proba: Predicted probabilities (0-1)
            model_name: Model name for plots
            
        Returns:
            Dict with all metrics
        """
        if not SKLEARN_AVAILABLE:
            logger.error("scikit-learn not available")
            return {}
        
        logger.info(f"Evaluating {model_name}")
        
        # Calculate metrics
        metrics = {
            'accuracy': accuracy_score(y_true, y_pred),
            'precision': precision_score(y_true, y_pred),
            'recall': recall_score(y_true, y_pred),
            'f1': f1_score(y_true, y_pred),
            'brier_score': brier_score_loss(y_true, y_pred_proba)
        }
        
        # ROC curve
        fpr, tpr, _ = roc_curve(y_true, y_pred_proba)
        metrics['roc_auc'] = auc(fpr, tpr)
        metrics['fpr'] = fpr
        metrics['tpr'] = tpr
        
        # Precision-Recall curve
        precision, recall, _ = precision_recall_curve(y_true, y_pred_proba)
        metrics['pr_auc'] = auc(recall, precision)
        metrics['precision_curve'] = precision
        metrics['recall_curve'] = recall
        
        # Confusion matrix
        metrics['confusion_matrix'] = confusion_matrix(y_true, y_pred)
        
        logger.info(f"ROC-AUC: {metrics['roc_auc']:.3f}")
        logger.info(f"Accuracy: {metrics['accuracy']:.3f}")
        logger.info(f"F1 Score: {metrics['f1']:.3f}")
        
        return metrics
    
    def plot_roc_curve(
        self,
        metrics_ensemble: Dict,
        metrics_baseline: Dict = None,
        save_path: str = None
    ):
        """
        Plot ROC curve comparing ensemble vs baseline
        """
        plt.figure(figsize=(10, 8))
        
        # Ensemble model
        plt.plot(
            metrics_ensemble['fpr'],
            metrics_ensemble['tpr'],
            label=f'Ensemble Model (AUC = {metrics_ensemble["roc_auc"]:.3f})',
            linewidth=3,
            color='#2E86AB'
        )
        
        # Baseline (if provided)
        if metrics_baseline:
            plt.plot(
                metrics_baseline['fpr'],
                metrics_baseline['tpr'],
                label=f'CWC Baseline (AUC = {metrics_baseline["roc_auc"]:.3f})',
                linewidth=2,
                linestyle='--',
                color='#A23B72'
            )
        
        # Random classifier
        plt.plot([0, 1], [0, 1], 'k--', label='Random', alpha=0.5)
        
        plt.xlabel('False Positive Rate', fontsize=14)
        plt.ylabel('True Positive Rate', fontsize=14)
        plt.title('ROC Curve Comparison', fontsize=16, fontweight='bold')
        plt.legend(loc='lower right', fontsize=12)
        plt.grid(True, alpha=0.3)
        
        if save_path:
            plt.savefig(save_path, dpi=300, bbox_inches='tight')
            logger.info(f"ROC curve saved to {save_path}")
        else:
            plt.savefig(self.output_dir / 'roc_curve.png', dpi=300, bbox_inches='tight')
        
        plt.close()
    
    def plot_confusion_matrix(
        self,
        cm: np.ndarray,
        labels: List[str] = None,
        save_path: str = None
    ):
        """
        Plot confusion matrix heatmap
        """
        if labels is None:
            labels = ['No Event', 'Event']
        
        plt.figure(figsize=(8, 6))
        
        sns.heatmap(
            cm,
            annot=True,
            fmt='d',
            cmap='Blues',
            xticklabels=labels,
            yticklabels=labels,
            cbar_kws={'label': 'Count'}
        )
        
        plt.xlabel('Predicted', fontsize=14)
        plt.ylabel('Actual', fontsize=14)
        plt.title('Confusion Matrix', fontsize=16, fontweight='bold')
        
        if save_path:
            plt.savefig(save_path, dpi=300, bbox_inches='tight')
        else:
            plt.savefig(self.output_dir / 'confusion_matrix.png', dpi=300, bbox_inches='tight')
        
        plt.close()
    
    def plot_false_positive_reduction(
        self,
        models: List[str],
        fpr_values: List[float],
        target_fpr: float = 0.1,
        save_path: str = None
    ):
        """
        Plot false positive rate comparison
        """
        plt.figure(figsize=(10, 6))
        
        colors = ['#E63946', '#F77F00', '#FCBF49', '#06D6A0']
        
        bars = plt.bar(models, fpr_values, color=colors[:len(models)])
        
        # Add value labels on bars
        for bar, value in zip(bars, fpr_values):
            height = bar.get_height()
            plt.text(
                bar.get_x() + bar.get_width() / 2,
                height,
                f'{value:.1%}',
                ha='center',
                va='bottom',
                fontsize=12,
                fontweight='bold'
            )
        
        plt.axhline(y=target_fpr, color='r', linestyle='--', linewidth=2, label=f'Target ({target_fpr:.0%})')
        
        plt.ylabel('False Positive Rate', fontsize=14)
        plt.title('False Positive Reduction Across Models', fontsize=16, fontweight='bold')
        plt.legend(fontsize=12)
        plt.ylim(0, max(fpr_values) * 1.2)
        plt.grid(axis='y', alpha=0.3)
        
        if save_path:
            plt.savefig(save_path, dpi=300, bbox_inches='tight')
        else:
            plt.savefig(self.output_dir / 'fpr_reduction.png', dpi=300, bbox_inches='tight')
        
        plt.close()
    
    def plot_accuracy_timeline(
        self,
        hours: np.ndarray,
        accuracy_ensemble: np.ndarray,
        accuracy_baseline: np.ndarray,
        save_path: str = None
    ):
        """
        Plot 48h forecast accuracy timeline
        """
        plt.figure(figsize=(12, 6))
        
        plt.plot(
            hours,
            accuracy_ensemble,
            'o-',
            label='Ensemble Model',
            linewidth=3,
            markersize=8,
            color='#2E86AB'
        )
        
        plt.plot(
            hours,
            accuracy_baseline,
            's--',
            label='CWC Baseline',
            linewidth=2,
            markersize=6,
            color='#A23B72'
        )
        
        plt.xlabel('Forecast Horizon (hours)', fontsize=14)
        plt.ylabel('Accuracy', fontsize=14)
        plt.title('Forecast Accuracy vs Time Horizon', fontsize=16, fontweight='bold')
        plt.legend(fontsize=12, loc='upper right')
        plt.grid(True, alpha=0.3)
        plt.ylim(0.4, 1.0)
        
        # Add shaded region for acceptable accuracy
        plt.axhspan(0.7, 1.0, alpha=0.1, color='green', label='Acceptable Range')
        
        if save_path:
            plt.savefig(save_path, dpi=300, bbox_inches='tight')
        else:
            plt.savefig(self.output_dir / 'accuracy_timeline.png', dpi=300, bbox_inches='tight')
        
        plt.close()
    
    def generate_comparison_summary(
        self,
        metrics_ensemble: Dict,
        metrics_baseline: Dict
    ) -> Dict:
        """
        Generate comparison summary
        """
        improvement = {
            'accuracy': (metrics_ensemble['accuracy'] - metrics_baseline['accuracy']) / metrics_baseline['accuracy'] * 100,
            'roc_auc': (metrics_ensemble['roc_auc'] - metrics_baseline['roc_auc']) / metrics_baseline['roc_auc'] * 100,
            'f1': (metrics_ensemble['f1'] - metrics_baseline['f1']) / metrics_baseline['f1'] * 100
        }
        
        # Calculate FPR from confusion matrix
        tn_e, fp_e, fn_e, tp_e = metrics_ensemble['confusion_matrix'].ravel()
        tn_b, fp_b, fn_b, tp_b = metrics_baseline['confusion_matrix'].ravel()
        
        fpr_ensemble = fp_e / (fp_e + tn_e) if (fp_e + tn_e) > 0 else 0
        fpr_baseline = fp_b / (fp_b + tn_b) if (fp_b + tn_b) > 0 else 0
        
        fpr_reduction = ((fpr_baseline - fpr_ensemble) / fpr_baseline * 100) if fpr_baseline > 0 else 0
        
        return {
            'accuracy_improvement_pct': improvement['accuracy'],
            'roc_auc_improvement_pct': improvement['roc_auc'],
            'f1_improvement_pct': improvement['f1'],
            'fpr_reduction_pct': fpr_reduction,
            'ensemble_fpr': fpr_ensemble,
            'baseline_fpr': fpr_baseline
        }


# Example usage
if __name__ == '__main__':
    if SKLEARN_AVAILABLE:
        # Mock data
        np.random.seed(42)
        n_samples = 1000
        
        # True labels
        y_true = np.random.binomial(1, 0.3, n_samples)
        
        # Ensemble predictions (better)
        y_pred_proba_ensemble = y_true * np.random.uniform(0.7, 0.95, n_samples) + \
                               (1 - y_true) * np.random.uniform(0.05, 0.3, n_samples)
        y_pred_ensemble = (y_pred_proba_ensemble > 0.5).astype(int)
        
        # Baseline predictions (worse)
        y_pred_proba_baseline = y_true * np.random.uniform(0.6, 0.85, n_samples) + \
                               (1 - y_true) * np.random.uniform(0.15, 0.4, n_samples)
        y_pred_baseline = (y_pred_proba_baseline > 0.5).astype(int)
        
        # Evaluate
        evaluator = ModelEvaluator()
        
        metrics_ensemble = evaluator.evaluate_model(y_true, y_pred_ensemble, y_pred_proba_ensemble, 'Ensemble')
        metrics_baseline = evaluator.evaluate_model(y_true, y_pred_baseline, y_pred_proba_baseline, 'Baseline')
        
        # Generate plots
        evaluator.plot_roc_curve(metrics_ensemble, metrics_baseline)
        evaluator.plot_confusion_matrix(metrics_ensemble['confusion_matrix'])
        evaluator.plot_false_positive_reduction(
            ['CWC Baseline', 'XGBoost', 'LSTM', 'Ensemble'],
            [0.25, 0.15, 0.12, 0.08]
        )
        
        # 48h timeline
        hours = np.arange(0, 49, 6)
        acc_ensemble = np.array([0.95, 0.92, 0.88, 0.85, 0.82, 0.78, 0.75, 0.72, 0.70])
        acc_baseline = np.array([0.85, 0.80, 0.75, 0.70, 0.65, 0.60, 0.55, 0.50, 0.48])
        evaluator.plot_accuracy_timeline(hours, acc_ensemble, acc_baseline)
        
        # Summary
        summary = evaluator.generate_comparison_summary(metrics_ensemble, metrics_baseline)
        print("\nComparison Summary:")
        for key, value in summary.items():
            print(f"  {key}: {value:.2f}")
    else:
        print("scikit-learn not available, skipping evaluation")
