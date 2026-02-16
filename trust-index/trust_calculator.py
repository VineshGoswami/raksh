"""
River Risk Trust Index Calculator
Scores alert reliability to reduce alert fatigue

Formula:
Trust Score = (
    Historical_Accuracy × 0.35 +
    (1 - False_Positive_Rate) × 0.25 +
    Model_Confidence × 0.20 +
    Ensemble_Agreement × 0.15 +
    Public_Response_Rate × 0.05
) × 100

Features:
- Exponential moving average smoothing
- Platt scaling calibration
- Reliability band classification
"""

import numpy as np
from typing import Dict, Tuple
import logging
from dataclasses import dataclass
from datetime import datetime, timedelta

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)


@dataclass
class TrustScore:
    """Trust score result"""
    alert_id: int
    trust_score: float
    reliability_band: str
    alert_classification: str
    components: Dict[str, float]
    recommendation: str
    historical_context: Dict


class TrustIndexCalculator:
    """
    Calculate alert reliability trust scores
    """
    
    def __init__(self, config: dict = None):
        self.config = config or {}
        
        # Smoothing parameter (exponential moving average)
        self.alpha = 0.3  # 30% weight to new data
        
        # Calibration parameters (Platt scaling)
        # Fitted from historical data
        self.calib_a = 1.2
        self.calib_b = -0.5
        
        # Mock historical data (in production, query from database)
        self.historical_accuracy = 0.85
        self.false_positive_rate = 0.12
        self.public_response_rate = 0.75
        
    def calculate_trust(
        self,
        alert_id: int,
        model_confidence: float,
        ensemble_agreement: float,
        historical_window_days: int = 365
    ) -> TrustScore:
        """
        Calculate trust score for an alert
        
        Args:
            alert_id: Alert ID
            model_confidence: ML model confidence (0-1)
            ensemble_agreement: % agreement between ensemble models (0-1)
            historical_window_days: Days to look back for historical metrics
            
        Returns:
            TrustScore object
        """
        logger.info(f"Calculating trust score for alert {alert_id}")
        
        # Get historical metrics (in production, query database)
        accuracy = self._get_historical_accuracy(historical_window_days)
        fpr = self._get_false_positive_rate(historical_window_days)
        response_rate = self._get_public_response_rate(historical_window_days)
        
        # Calculate raw trust score
        raw_trust = (
            accuracy * 0.35 +
            (1 - fpr) * 0.25 +
            model_confidence * 0.20 +
            ensemble_agreement * 0.15 +
            response_rate * 0.05
        ) * 100
        
        # Apply exponential smoothing
        smoothed_trust = self._smooth_score(raw_trust)
        
        # Calibrate using Platt scaling
        calibrated_trust = self._calibrate_score(smoothed_trust)
        
        # Classify reliability band
        reliability_band = self._classify_reliability(calibrated_trust)
        
        # Determine alert classification
        alert_classification = self._classify_alert(calibrated_trust, model_confidence)
        
        # Generate recommendation
        recommendation = self._generate_recommendation(
            reliability_band,
            calibrated_trust,
            model_confidence
        )
        
        # Historical context
        historical_context = self._get_historical_context(historical_window_days)
        
        components = {
            'historical_accuracy': accuracy,
            'false_positive_rate': fpr,
            'model_confidence': model_confidence,
            'ensemble_agreement': ensemble_agreement,
            'public_response_rate': response_rate
        }
        
        logger.info(f"Trust score: {calibrated_trust:.1f} ({reliability_band})")
        
        return TrustScore(
            alert_id=alert_id,
            trust_score=calibrated_trust,
            reliability_band=reliability_band,
            alert_classification=alert_classification,
            components=components,
            recommendation=recommendation,
            historical_context=historical_context
        )
    
    def _get_historical_accuracy(self, days: int) -> float:
        """
        Get historical accuracy from database
        
        In production: Query alert_performance_log
        """
        # Mock: Use stored value with some variation
        return self.historical_accuracy + np.random.normal(0, 0.02)
    
    def _get_false_positive_rate(self, days: int) -> float:
        """Get false positive rate from database"""
        return self.false_positive_rate + np.random.normal(0, 0.01)
    
    def _get_public_response_rate(self, days: int) -> float:
        """Get public response rate from database"""
        return self.public_response_rate + np.random.normal(0, 0.03)
    
    def _smooth_score(self, raw_score: float) -> float:
        """
        Apply exponential moving average smoothing
        
        Prevents single events from dominating the score
        """
        # In production, get previous smoothed score from database
        previous_smoothed = 80.0  # Mock previous value
        
        smoothed = self.alpha * raw_score + (1 - self.alpha) * previous_smoothed
        
        return smoothed
    
    def _calibrate_score(self, score: float) -> float:
        """
        Calibrate score using Platt scaling
        
        Maps raw scores to calibrated probabilities
        """
        # Normalize to [0, 1]
        normalized = score / 100
        
        # Platt scaling: P = 1 / (1 + exp(-(A*x + B)))
        calibrated_prob = 1 / (1 + np.exp(-(self.calib_a * normalized + self.calib_b)))
        
        # Back to [0, 100]
        calibrated_score = calibrated_prob * 100
        
        return calibrated_score
    
    def _classify_reliability(self, score: float) -> str:
        """
        Classify reliability band
        
        Bands:
        - HIGH: 80-100
        - MEDIUM: 60-79
        - LOW: 40-59
        - VERY_LOW: 0-39
        """
        if score >= 80:
            return 'HIGH'
        elif score >= 60:
            return 'MEDIUM'
        elif score >= 40:
            return 'LOW'
        else:
            return 'VERY_LOW'
    
    def _classify_alert(self, trust_score: float, model_confidence: float) -> str:
        """
        Classify alert action level
        """
        if trust_score >= 80 and model_confidence >= 0.8:
            return 'IMMEDIATE_ACTION_REQUIRED'
        elif trust_score >= 60:
            return 'ADVISORY_ISSUED'
        elif trust_score >= 40:
            return 'MONITOR_CLOSELY'
        else:
            return 'INTERNAL_TRACKING_ONLY'
    
    def _generate_recommendation(
        self,
        reliability_band: str,
        trust_score: float,
        model_confidence: float
    ) -> str:
        """Generate action recommendation"""
        
        recommendations = {
            'HIGH': f"High reliability (score: {trust_score:.1f}) - Activate full emergency response and SDRF deployment",
            'MEDIUM': f"Medium reliability (score: {trust_score:.1f}) - Issue advisory, prepare resources, monitor situation",
            'LOW': f"Low reliability (score: {trust_score:.1f}) - Monitor closely, inform authorities, avoid public alert",
            'VERY_LOW': f"Very low reliability (score: {trust_score:.1f}) - Internal tracking only, investigate model performance"
        }
        
        return recommendations.get(reliability_band, "Unknown reliability band")
    
    def _get_historical_context(self, days: int) -> Dict:
        """Get historical context for transparency"""
        
        # Mock data (in production, query database)
        total_alerts = 45
        correct_predictions = 38
        false_alarms = 7
        
        return {
            'lookback_period_days': days,
            'total_alerts_issued': total_alerts,
            'correct_predictions': correct_predictions,
            'false_alarms': false_alarms,
            'accuracy_percent': (correct_predictions / total_alerts) * 100
        }
    
    def update_performance_log(
        self,
        alert_id: int,
        actual_event: bool,
        verification_date: datetime
    ):
        """
        Update performance log after event verification
        
        This is crucial for continuous improvement
        """
        logger.info(f"Updating performance log for alert {alert_id}")
        
        # In production: Update database
        # UPDATE alert_performance_log
        # SET actual_event = :actual_event, verification_date = :verification_date
        # WHERE alert_id = :alert_id
        
        # Recalculate historical metrics
        self._recalculate_metrics()
    
    def _recalculate_metrics(self):
        """Recalculate historical metrics after new data"""
        # In production: Query and aggregate from database
        pass


# Example usage
if __name__ == '__main__':
    calculator = TrustIndexCalculator()
    
    # Calculate trust for a high-confidence alert
    trust_score = calculator.calculate_trust(
        alert_id=12345,
        model_confidence=0.88,
        ensemble_agreement=0.92
    )
    
    print(f"\nTrust Score: {trust_score.trust_score:.1f}")
    print(f"Reliability Band: {trust_score.reliability_band}")
    print(f"Classification: {trust_score.alert_classification}")
    print(f"Recommendation: {trust_score.recommendation}")
    print(f"\nComponents:")
    for key, value in trust_score.components.items():
        print(f"  {key}: {value:.3f}")
    print(f"\nHistorical Context:")
    for key, value in trust_score.historical_context.items():
        print(f"  {key}: {value}")
