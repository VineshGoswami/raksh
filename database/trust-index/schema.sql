-- Trust Index Database Schema
-- Tracks alert performance and trust calibration

-- Alert performance log
CREATE TABLE IF NOT EXISTS alert_performance_log (
    id SERIAL PRIMARY KEY,
    alert_id INTEGER NOT NULL,
    alert_date TIMESTAMP NOT NULL,
    alert_type VARCHAR(50) NOT NULL,  -- 'flood', 'landslide', 'erosion'
    predicted_event BOOLEAN NOT NULL,
    predicted_severity VARCHAR(20),
    actual_event BOOLEAN,  -- NULL until verified
    actual_severity VARCHAR(20),
    verification_date TIMESTAMP,
    model_confidence DOUBLE PRECISION CHECK (model_confidence >= 0 AND model_confidence <= 1),
    ensemble_agreement DOUBLE PRECISION CHECK (ensemble_agreement >= 0 AND ensemble_agreement <= 1),
    public_response_count INTEGER DEFAULT 0,
    trust_score DOUBLE PRECISION CHECK (trust_score >= 0 AND trust_score <= 100),
    reliability_band VARCHAR(20) CHECK (reliability_band IN ('HIGH', 'MEDIUM', 'LOW', 'VERY_LOW')),
    alert_classification VARCHAR(50),
    metadata JSONB,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_alert_performance_date ON alert_performance_log(alert_date);
CREATE INDEX idx_alert_performance_type ON alert_performance_log(alert_type);
CREATE INDEX idx_alert_performance_verified ON alert_performance_log(actual_event) WHERE actual_event IS NOT NULL;
CREATE INDEX idx_alert_performance_reliability ON alert_performance_log(reliability_band);

-- Trust calibration parameters
CREATE TABLE IF NOT EXISTS trust_calibration_params (
    id SERIAL PRIMARY KEY,
    model_version VARCHAR(20) NOT NULL,
    alert_type VARCHAR(50) NOT NULL,
    param_a DOUBLE PRECISION NOT NULL,  -- Platt scaling parameter A
    param_b DOUBLE PRECISION NOT NULL,  -- Platt scaling parameter B
    smoothing_alpha DOUBLE PRECISION DEFAULT 0.3,
    calibration_date TIMESTAMP NOT NULL,
    num_samples INTEGER NOT NULL,
    validation_accuracy DOUBLE PRECISION,
    metadata JSONB,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_calibration_model ON trust_calibration_params(model_version, alert_type);

-- Smoothed metrics (for exponential moving average)
CREATE TABLE IF NOT EXISTS trust_smoothed_metrics (
    id SERIAL PRIMARY KEY,
    metric_date DATE NOT NULL,
    alert_type VARCHAR(50) NOT NULL,
    smoothed_accuracy DOUBLE PRECISION,
    smoothed_fpr DOUBLE PRECISION,
    smoothed_response_rate DOUBLE PRECISION,
    raw_accuracy DOUBLE PRECISION,
    raw_fpr DOUBLE PRECISION,
    raw_response_rate DOUBLE PRECISION,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(metric_date, alert_type)
);

CREATE INDEX idx_smoothed_metrics_date ON trust_smoothed_metrics(metric_date DESC);

-- Comments
COMMENT ON TABLE alert_performance_log IS 'Historical alert performance for trust score calculation';
COMMENT ON TABLE trust_calibration_params IS 'Calibration parameters for trust score mapping';
COMMENT ON TABLE trust_smoothed_metrics IS 'Exponentially smoothed metrics to prevent score volatility';

-- Example queries

-- Calculate historical accuracy for last 365 days
-- SELECT 
--     COUNT(CASE WHEN predicted_event = actual_event THEN 1 END)::FLOAT / COUNT(*) as accuracy
-- FROM alert_performance_log
-- WHERE actual_event IS NOT NULL
--   AND alert_date >= CURRENT_DATE - INTERVAL '365 days';

-- Calculate false positive rate
-- SELECT 
--     COUNT(CASE WHEN predicted_event = TRUE AND actual_event = FALSE THEN 1 END)::FLOAT / 
--     COUNT(CASE WHEN predicted_event = TRUE THEN 1 END) as false_positive_rate
-- FROM alert_performance_log
-- WHERE actual_event IS NOT NULL
--   AND alert_date >= CURRENT_DATE - INTERVAL '365 days';

-- Get trust score trend over time
-- SELECT 
--     DATE_TRUNC('month', alert_date) as month,
--     AVG(trust_score) as avg_trust_score,
--     COUNT(*) as num_alerts
-- FROM alert_performance_log
-- WHERE trust_score IS NOT NULL
-- GROUP BY DATE_TRUNC('month', alert_date)
-- ORDER BY month DESC;
