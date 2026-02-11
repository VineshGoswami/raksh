import numpy as np
from scipy import stats

class PhysicalFeasibilityValidator:
    def validate_slope(self, elevation_m, flood_prediction, slope_threshold=20):
        """
        Validates if flood prediction makes sense given the slope.
        Steep slopes (e.g. > 20 degrees) typically don't hold standing water (floods).
        
        Returns:
        - feasibility_score (0.0 to 1.0): 1.0 means physically feasible.
        - reason (str): Explanation if feasibility is low.
        """
        # Simplistic slope estimation: deeper water on higher elevation is unlikely? 
        # Actually checking if "High Flood Risk" coincides with "Steep Slope".
        
        # For this demo, we assume we receive a single point validation or a small grid summary.
        # If flood_prediction is High (e.g. 1) and slope is steep, feasibility is Low.
        
        # Mocking slope calculation from elevation check (if we had a grid).
        # Here we'll use a heuristic: if elevation is high (>2000m) it's likely steep/mountainous in this region.
        
        is_steep = False
        if elevation_m > 2000: # Heuristic for Tehri Garhwal region
             is_steep = True
             
        if is_steep and flood_prediction == 3: # 3 = Critical
             return 0.4, "High flood risk predicted on likely steep terrain (physically improbable)."
             
        return 1.0, "Physical physics constraints satisfied."

    def validate_flow(self, flow_direction_deg, flood_prediction):
        """
        Checks if water follows gravity/river network.
        """
        # Placeholder for complex hydrological validation
        return 1.0, "Flow direction consistent with topography."

class DriftDetector:
    def __init__(self):
        # Mock historical stats for "flood_risk_score"
        # Mean: 45, StdDev: 15
        self.historical_mean = 45.0
        self.historical_std = 15.0
        
    def check_drift(self, current_risk_score):
        """
        Checks if the current prediction is an anomaly compared to historical trends.
        """
        z_score = (current_risk_score - self.historical_mean) / self.historical_std
        
        if abs(z_score) > 3:
            return True, f"Prediction anomaly detected (Z-Score: {z_score:.2f})."
        
        return False, "Prediction consistent with historical patterns."

class TrustClassifier:
    def classify(self, model_confidence, feasibility_score, drift_detected):
        """
        Aggregates metrics into a final Trust Classification.
        """
        drift_penalty = 0.3 if drift_detected else 0.0
        
        # Final trust score calculation
        trust_score = (model_confidence * 0.5) + (feasibility_score * 0.5) - drift_penalty
        
        # Clamp between 0 and 1
        trust_score = max(0.0, min(1.0, trust_score))
        
        level = "Low"
        if trust_score > 0.8:
            level = "High"
        elif trust_score > 0.5:
            level = "Medium"
            
        return level, trust_score

risk_validator = PhysicalFeasibilityValidator()
drift_detector = DriftDetector()
trust_classifier = TrustClassifier()

def analyze_risk(data):
    """
    Main entry point for risk analysis.
    Expected data:
    - elevation_m (float)
    - flood_prediction_class (int): 0-3
    - flood_risk_score (float): 0-100
    - model_confidence (float): 0-1
    """
    elevation = data.get("elevation_m", 1500)
    pred_class = data.get("flood_prediction_class", 0)
    risk_score = data.get("flood_risk_score", 50)
    confidence = data.get("model_confidence", 0.8)
    
    # 1. Physical Feasibility
    feasibility_score, phy_reason = risk_validator.validate_slope(elevation, pred_class)
    
    # 2. Drift Detection
    is_drift, drift_reason = drift_detector.check_drift(risk_score)
    
    # 3. Trust Classification
    trust_level, trust_score = trust_classifier.classify(confidence, feasibility_score, is_drift)
    
    reasons = []
    if feasibility_score < 0.8:
        reasons.append(phy_reason)
    if is_drift:
        reasons.append(drift_reason)
    if not reasons:
        reasons.append("All validation checks passed.")
        
    return {
        "trust_level": trust_level,
        "trust_score": round(trust_score, 2),
        "physical_validity": "Valid" if feasibility_score > 0.8 else "Questionable",
        "drift_status": "Detected" if is_drift else "Stable",
        "reasons": reasons
    }
