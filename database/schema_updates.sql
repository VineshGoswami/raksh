-- Risk Predictions Table for AI/ML Output
CREATE TABLE IF NOT EXISTS risk_predictions (
    id SERIAL PRIMARY KEY,
    region_code VARCHAR(50) REFERENCES regions_config(region_code),
    flood_risk_score DECIMAL(5,2),
    landslide_risk_score DECIMAL(5,2),
    compound_risk_score DECIMAL(5,2),
    confidence_score DECIMAL(5,2), -- 0.0 to 1.0
    factors JSONB, -- Stores contributing factors e.g. {"rainfall": 0.8, "soil": 0.5}
    explanation TEXT, -- Human readable explanation
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_risk_predictions_region ON risk_predictions(region_code);
CREATE INDEX IF NOT EXISTS idx_risk_predictions_created ON risk_predictions(created_at);

-- Insert dummy initial prediction for testing
INSERT INTO risk_predictions (region_code, flood_risk_score, landslide_risk_score, compound_risk_score, confidence_score, factors, explanation)
VALUES 
('tehri-garhwal', 45.5, 30.2, 38.0, 0.85, 
 '{"rainfall_intensity": "moderate", "soil_saturation": "high", "slope_risk": "medium"}'::jsonb,
 'Current risk is MODERATE due to recent rainfall accumulation in high-slope areas. Soil saturation levels are elevated, increasing susceptibility.'
);
