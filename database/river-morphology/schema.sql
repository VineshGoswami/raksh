-- River Morphology Database Schema
-- PostGIS tables for river boundary tracking and erosion prediction

-- Enable PostGIS extension
CREATE EXTENSION IF NOT EXISTS postgis;

-- River boundaries (time-series)
CREATE TABLE IF NOT EXISTS river_boundaries (
    id SERIAL PRIMARY KEY,
    river_name VARCHAR(100) NOT NULL,
    segment_id VARCHAR(50) NOT NULL,
    boundary GEOGRAPHY(POLYGON, 4326) NOT NULL,
    capture_date DATE NOT NULL,
    source VARCHAR(50) NOT NULL,  -- 'sentinel', 'landsat', 'mock'
    area_sqm DOUBLE PRECISION,
    image_id VARCHAR(100),
    metadata JSONB,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(segment_id, capture_date, source)
);

-- Spatial index on boundary
CREATE INDEX idx_river_boundaries_geom ON river_boundaries USING GIST(boundary);
CREATE INDEX idx_river_boundaries_date ON river_boundaries(capture_date);
CREATE INDEX idx_river_boundaries_segment ON river_boundaries(segment_id);

-- Erosion zones
CREATE TABLE IF NOT EXISTS erosion_zones (
    id SERIAL PRIMARY KEY,
    river_name VARCHAR(100) NOT NULL,
    segment_id VARCHAR(50) NOT NULL,
    erosion_polygon GEOGRAPHY(POLYGON, 4326) NOT NULL,
    erosion_area_sqm DOUBLE PRECISION NOT NULL,
    erosion_rate_m_per_year DOUBLE PRECISION,
    detection_date DATE NOT NULL,
    start_date DATE,
    end_date DATE,
    severity VARCHAR(20) CHECK (severity IN ('low', 'moderate', 'high', 'critical')),
    metadata JSONB,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Spatial index on erosion zones
CREATE INDEX idx_erosion_zones_geom ON erosion_zones USING GIST(erosion_polygon);
CREATE INDEX idx_erosion_zones_date ON erosion_zones(detection_date);
CREATE INDEX idx_erosion_zones_severity ON erosion_zones(severity);

-- Accretion zones (areas gained)
CREATE TABLE IF NOT EXISTS accretion_zones (
    id SERIAL PRIMARY KEY,
    river_name VARCHAR(100) NOT NULL,
    segment_id VARCHAR(50) NOT NULL,
    accretion_polygon GEOGRAPHY(POLYGON, 4326) NOT NULL,
    accretion_area_sqm DOUBLE PRECISION NOT NULL,
    accretion_rate_m_per_year DOUBLE PRECISION,
    detection_date DATE NOT NULL,
    start_date DATE,
    end_date DATE,
    metadata JSONB,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_accretion_zones_geom ON accretion_zones USING GIST(accretion_polygon);

-- Drift predictions
CREATE TABLE IF NOT EXISTS drift_predictions (
    id SERIAL PRIMARY KEY,
    river_name VARCHAR(100) NOT NULL,
    segment_id VARCHAR(50) NOT NULL,
    predicted_boundary GEOGRAPHY(POLYGON, 4326) NOT NULL,
    prediction_date DATE NOT NULL,
    forecast_months INTEGER NOT NULL CHECK (forecast_months IN (6, 12)),
    confidence DOUBLE PRECISION CHECK (confidence >= 0 AND confidence <= 1),
    predicted_migration_distance_m DOUBLE PRECISION,
    model_version VARCHAR(20),
    metadata JSONB,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_drift_predictions_geom ON drift_predictions USING GIST(predicted_boundary);
CREATE INDEX idx_drift_predictions_date ON drift_predictions(prediction_date);
CREATE INDEX idx_drift_predictions_segment ON drift_predictions(segment_id);

-- Erosion hotspots
CREATE TABLE IF NOT EXISTS erosion_hotspots (
    id SERIAL PRIMARY KEY,
    river_name VARCHAR(100) NOT NULL,
    segment_id VARCHAR(50) NOT NULL,
    location GEOGRAPHY(POINT, 4326) NOT NULL,
    risk_score DOUBLE PRECISION NOT NULL CHECK (risk_score >= 0 AND risk_score <= 1),
    erosion_rate_m_per_year DOUBLE PRECISION,
    cluster_significance DOUBLE PRECISION,  -- Gi* statistic
    detection_date DATE NOT NULL,
    metadata JSONB,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_erosion_hotspots_geom ON erosion_hotspots USING GIST(location);
CREATE INDEX idx_erosion_hotspots_risk ON erosion_hotspots(risk_score DESC);

-- Village erosion risk scores
CREATE TABLE IF NOT EXISTS village_erosion_risk (
    id SERIAL PRIMARY KEY,
    village_id INTEGER,  -- References admin_boundaries if exists
    village_name VARCHAR(200) NOT NULL,
    river_segment_id VARCHAR(50) NOT NULL,
    location GEOGRAPHY(POINT, 4326) NOT NULL,
    risk_score DOUBLE PRECISION NOT NULL CHECK (risk_score >= 0 AND risk_score <= 1),
    risk_category VARCHAR(20) CHECK (risk_category IN ('LOW', 'MODERATE', 'HIGH', 'CRITICAL')),
    distance_to_erosion_m DOUBLE PRECISION,
    affected_population INTEGER,
    assessment_date DATE NOT NULL,
    forecast_months INTEGER,
    metadata JSONB,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_village_erosion_risk_geom ON village_erosion_risk USING GIST(location);
CREATE INDEX idx_village_erosion_risk_category ON village_erosion_risk(risk_category);
CREATE INDEX idx_village_erosion_risk_score ON village_erosion_risk(risk_score DESC);

-- DEM terrain data (optional, for caching)
CREATE TABLE IF NOT EXISTS terrain_data (
    id SERIAL PRIMARY KEY,
    segment_id VARCHAR(50) NOT NULL,
    bounds GEOGRAPHY(POLYGON, 4326) NOT NULL,
    resolution_m DOUBLE PRECISION NOT NULL,
    slope_raster RASTER,
    aspect_raster RASTER,
    spi_raster RASTER,  -- Stream Power Index
    metadata JSONB,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_terrain_data_geom ON terrain_data USING GIST(bounds);

-- Comments for documentation
COMMENT ON TABLE river_boundaries IS 'Time-series river boundary polygons from satellite imagery';
COMMENT ON TABLE erosion_zones IS 'Detected erosion zones with rates and severity';
COMMENT ON TABLE drift_predictions IS 'Predicted future river boundaries (6-12 month forecast)';
COMMENT ON TABLE erosion_hotspots IS 'High-risk erosion locations identified by spatial clustering';
COMMENT ON TABLE village_erosion_risk IS 'Village-level risk scores for erosion impact';

-- Example queries

-- Find villages at high risk
-- SELECT village_name, risk_score, risk_category, distance_to_erosion_m
-- FROM village_erosion_risk
-- WHERE risk_category IN ('HIGH', 'CRITICAL')
-- ORDER BY risk_score DESC;

-- Calculate erosion area change over time
-- WITH boundary_changes AS (
--     SELECT 
--         r1.segment_id,
--         r1.capture_date as date1,
--         r2.capture_date as date2,
--         ST_Area(ST_Difference(r1.boundary::geometry, r2.boundary::geometry)::geography) as erosion_area
--     FROM river_boundaries r1
--     JOIN river_boundaries r2 ON r1.segment_id = r2.segment_id
--     WHERE r2.capture_date > r1.capture_date
-- )
-- SELECT segment_id, date1, date2, erosion_area / 1000000 as erosion_sqkm
-- FROM boundary_changes
-- ORDER BY erosion_area DESC;

-- Find villages within 1km of erosion zones
-- SELECT 
--     v.village_name,
--     v.risk_score,
--     ST_Distance(v.location, e.erosion_polygon) as distance_m
-- FROM village_erosion_risk v
-- JOIN erosion_zones e ON ST_DWithin(v.location, e.erosion_polygon, 1000)
-- WHERE e.severity IN ('high', 'critical')
-- ORDER BY distance_m ASC;
