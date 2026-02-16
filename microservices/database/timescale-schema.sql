-- TimescaleDB Schema for RakshaDhara Time-Series Data
-- This schema handles high-frequency sensor data ingestion

-- Enable TimescaleDB extension
CREATE EXTENSION IF NOT EXISTS timescaledb;

-- Sensor Data Hypertable
CREATE TABLE IF NOT EXISTS sensor_data (
    time TIMESTAMPTZ NOT NULL,
    sensor_id VARCHAR(50) NOT NULL,
    sensor_type VARCHAR(50) NOT NULL, -- 'rainfall', 'water_level', 'soil_moisture', 'seismic'
    location GEOGRAPHY(POINT, 4326),
    latitude DOUBLE PRECISION,
    longitude DOUBLE PRECISION,
    value DOUBLE PRECISION NOT NULL,
    unit VARCHAR(20),
    quality_flag SMALLINT DEFAULT 1, -- 1=good, 2=questionable, 3=bad
    metadata JSONB,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Convert to hypertable (partitioned by time)
SELECT create_hypertable('sensor_data', 'time', if_not_exists => TRUE);

-- Create indexes for common queries
CREATE INDEX IF NOT EXISTS idx_sensor_data_sensor_id_time ON sensor_data (sensor_id, time DESC);
CREATE INDEX IF NOT EXISTS idx_sensor_data_sensor_type_time ON sensor_data (sensor_type, time DESC);
CREATE INDEX IF NOT EXISTS idx_sensor_data_location ON sensor_data USING GIST(location);

-- Continuous Aggregate: Hourly sensor averages
CREATE MATERIALIZED VIEW IF NOT EXISTS sensor_data_hourly
WITH (timescaledb.continuous) AS
SELECT
    time_bucket('1 hour', time) AS bucket,
    sensor_id,
    sensor_type,
    AVG(value) AS avg_value,
    MAX(value) AS max_value,
    MIN(value) AS min_value,
    COUNT(*) AS sample_count
FROM sensor_data
GROUP BY bucket, sensor_id, sensor_type
WITH NO DATA;

-- Refresh policy for continuous aggregate (refresh every hour)
SELECT add_continuous_aggregate_policy('sensor_data_hourly',
    start_offset => INTERVAL '3 hours',
    end_offset => INTERVAL '1 hour',
    schedule_interval => INTERVAL '1 hour',
    if_not_exists => TRUE
);

-- Continuous Aggregate: Daily sensor statistics
CREATE MATERIALIZED VIEW IF NOT EXISTS sensor_data_daily
WITH (timescaledb.continuous) AS
SELECT
    time_bucket('1 day', time) AS bucket,
    sensor_id,
    sensor_type,
    AVG(value) AS avg_value,
    MAX(value) AS max_value,
    MIN(value) AS min_value,
    STDDEV(value) AS stddev_value,
    COUNT(*) AS sample_count
FROM sensor_data
GROUP BY bucket, sensor_id, sensor_type
WITH NO DATA;

-- Refresh policy for daily aggregate
SELECT add_continuous_aggregate_policy('sensor_data_daily',
    start_offset => INTERVAL '7 days',
    end_offset => INTERVAL '1 day',
    schedule_interval => INTERVAL '1 day',
    if_not_exists => TRUE
);

-- Retention policy: Keep raw data for 1 year, then drop
SELECT add_retention_policy('sensor_data', INTERVAL '365 days', if_not_exists => TRUE);

-- Compression policy: Compress data older than 7 days
ALTER TABLE sensor_data SET (
    timescaledb.compress,
    timescaledb.compress_segmentby = 'sensor_id, sensor_type',
    timescaledb.compress_orderby = 'time DESC'
);

SELECT add_compression_policy('sensor_data', INTERVAL '7 days', if_not_exists => TRUE);

-- Alert Events Hypertable (for tracking when alerts were triggered)
CREATE TABLE IF NOT EXISTS alert_events (
    time TIMESTAMPTZ NOT NULL,
    alert_id UUID NOT NULL,
    alert_type VARCHAR(50) NOT NULL, -- 'flood', 'landslide', 'earthquake'
    severity VARCHAR(20) NOT NULL, -- 'critical', 'high', 'medium', 'low'
    location GEOGRAPHY(POINT, 4326),
    latitude DOUBLE PRECISION,
    longitude DOUBLE PRECISION,
    affected_area GEOGRAPHY(POLYGON, 4326),
    trigger_value DOUBLE PRECISION,
    threshold_value DOUBLE PRECISION,
    message TEXT,
    channels JSONB, -- ['sms', 'whatsapp', 'websocket']
    recipients_count INTEGER,
    metadata JSONB,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

SELECT create_hypertable('alert_events', 'time', if_not_exists => TRUE);

CREATE INDEX IF NOT EXISTS idx_alert_events_type_time ON alert_events (alert_type, time DESC);
CREATE INDEX IF NOT EXISTS idx_alert_events_severity_time ON alert_events (severity, time DESC);
CREATE INDEX IF NOT EXISTS idx_alert_events_location ON alert_events USING GIST(location);

-- Prediction Results Hypertable (for tracking ML model predictions over time)
CREATE TABLE IF NOT EXISTS prediction_results (
    time TIMESTAMPTZ NOT NULL,
    prediction_id UUID NOT NULL,
    model_name VARCHAR(100) NOT NULL,
    model_version VARCHAR(20) NOT NULL,
    prediction_type VARCHAR(50) NOT NULL, -- 'flood', 'landslide', 'risk_score'
    location GEOGRAPHY(POINT, 4326),
    latitude DOUBLE PRECISION,
    longitude DOUBLE PRECISION,
    predicted_value DOUBLE PRECISION,
    confidence_score DOUBLE PRECISION,
    input_features JSONB,
    output_data JSONB,
    execution_time_ms INTEGER,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

SELECT create_hypertable('prediction_results', 'time', if_not_exists => TRUE);

CREATE INDEX IF NOT EXISTS idx_prediction_results_model_time ON prediction_results (model_name, time DESC);
CREATE INDEX IF NOT EXISTS idx_prediction_results_type_time ON prediction_results (prediction_type, time DESC);

-- Retention policy for predictions (keep for 6 months)
SELECT add_retention_policy('prediction_results', INTERVAL '180 days', if_not_exists => TRUE);

-- System Metrics Hypertable (for monitoring service health)
CREATE TABLE IF NOT EXISTS system_metrics (
    time TIMESTAMPTZ NOT NULL,
    service_name VARCHAR(50) NOT NULL,
    metric_name VARCHAR(100) NOT NULL,
    metric_value DOUBLE PRECISION NOT NULL,
    unit VARCHAR(20),
    tags JSONB,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

SELECT create_hypertable('system_metrics', 'time', if_not_exists => TRUE);

CREATE INDEX IF NOT EXISTS idx_system_metrics_service_time ON system_metrics (service_name, time DESC);
CREATE INDEX IF NOT EXISTS idx_system_metrics_name_time ON system_metrics (metric_name, time DESC);

-- Retention policy for metrics (keep for 90 days)
SELECT add_retention_policy('system_metrics', INTERVAL '90 days', if_not_exists => TRUE);

-- Insert sample data for testing
INSERT INTO sensor_data (time, sensor_id, sensor_type, latitude, longitude, location, value, unit)
VALUES
    (NOW() - INTERVAL '1 hour', 'S001', 'rainfall', 30.3753, 78.2676, ST_SetSRID(ST_MakePoint(78.2676, 30.3753), 4326), 125.5, 'mm'),
    (NOW() - INTERVAL '2 hours', 'S001', 'rainfall', 30.3753, 78.2676, ST_SetSRID(ST_MakePoint(78.2676, 30.3753), 4326), 98.3, 'mm'),
    (NOW() - INTERVAL '1 hour', 'S002', 'water_level', 30.3800, 78.2700, ST_SetSRID(ST_MakePoint(78.2700, 30.3800), 4326), 3.2, 'm'),
    (NOW() - INTERVAL '2 hours', 'S002', 'water_level', 30.3800, 78.2700, ST_SetSRID(ST_MakePoint(78.2700, 30.3800), 4326), 2.8, 'm')
ON CONFLICT DO NOTHING;

-- Refresh continuous aggregates
CALL refresh_continuous_aggregate('sensor_data_hourly', NULL, NULL);
CALL refresh_continuous_aggregate('sensor_data_daily', NULL, NULL);

COMMENT ON TABLE sensor_data IS 'High-frequency sensor data from IoT devices and weather stations';
COMMENT ON TABLE alert_events IS 'Historical record of all disaster alerts triggered';
COMMENT ON TABLE prediction_results IS 'ML model prediction results for auditing and analysis';
COMMENT ON TABLE system_metrics IS 'Service health and performance metrics';
