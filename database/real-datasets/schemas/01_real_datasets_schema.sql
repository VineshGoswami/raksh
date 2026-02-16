-- ============================================================================
-- Real Disaster Datasets Schema for RakshaDhara
-- ============================================================================
-- This schema integrates real data from:
-- - CWC (Central Water Commission) - River gauge data
-- - IMD (India Meteorological Department) - Rainfall data
-- - NASA SRTM / ISRO CartoDEM - Digital Elevation Models
-- - NDMA (National Disaster Management Authority) - Hazard maps
-- ============================================================================

-- Enable required extensions
CREATE EXTENSION IF NOT EXISTS postgis;
CREATE EXTENSION IF NOT EXISTS postgis_raster;
CREATE EXTENSION IF NOT EXISTS timescaledb;

-- ============================================================================
-- MASTER TABLES (Reference Data)
-- ============================================================================

-- CWC River Gauge Stations
CREATE TABLE IF NOT EXISTS cwc_gauge_stations (
    station_id VARCHAR(50) PRIMARY KEY,
    station_name VARCHAR(200) NOT NULL,
    river_name VARCHAR(100) NOT NULL,
    basin_name VARCHAR(100),
    state VARCHAR(100),
    district VARCHAR(100),
    location GEOGRAPHY(POINT, 4326) NOT NULL,
    latitude DOUBLE PRECISION,
    longitude DOUBLE PRECISION,
    elevation_m DOUBLE PRECISION,
    danger_level_m DOUBLE PRECISION,
    warning_level_m DOUBLE PRECISION,
    installed_date DATE,
    status VARCHAR(20) DEFAULT 'active' CHECK (status IN ('active', 'inactive', 'maintenance')),
    metadata JSONB,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

COMMENT ON TABLE cwc_gauge_stations IS 'CWC river gauge station master data from India-WRIS';
COMMENT ON COLUMN cwc_gauge_stations.danger_level_m IS 'Critical water level threshold for flooding';
COMMENT ON COLUMN cwc_gauge_stations.warning_level_m IS 'Warning threshold for flood alerts';

-- Spatial and attribute indexes
CREATE INDEX idx_cwc_stations_location ON cwc_gauge_stations USING GIST(location);
CREATE INDEX idx_cwc_stations_river ON cwc_gauge_stations(river_name);
CREATE INDEX idx_cwc_stations_state_district ON cwc_gauge_stations(state, district);
CREATE INDEX idx_cwc_stations_status ON cwc_gauge_stations(status) WHERE status = 'active';

-- ============================================================================

-- IMD Rainfall Stations
CREATE TABLE IF NOT EXISTS imd_rainfall_stations (
    station_id VARCHAR(50) PRIMARY KEY,
    station_name VARCHAR(200) NOT NULL,
    state VARCHAR(100),
    district VARCHAR(100),
    location GEOGRAPHY(POINT, 4326) NOT NULL,
    latitude DOUBLE PRECISION,
    longitude DOUBLE PRECISION,
    elevation_m DOUBLE PRECISION,
    station_type VARCHAR(50) CHECK (station_type IN ('automatic', 'manual', 'gridded', 'satellite')),
    operational_since DATE,
    status VARCHAR(20) DEFAULT 'active',
    metadata JSONB,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

COMMENT ON TABLE imd_rainfall_stations IS 'IMD rainfall monitoring station master data';

CREATE INDEX idx_imd_stations_location ON imd_rainfall_stations USING GIST(location);
CREATE INDEX idx_imd_stations_district ON imd_rainfall_stations(state, district);
CREATE INDEX idx_imd_stations_type ON imd_rainfall_stations(station_type);

-- ============================================================================

-- Administrative Boundaries (States, Districts, Blocks, Villages)
CREATE TABLE IF NOT EXISTS admin_boundaries (
    id SERIAL PRIMARY KEY,
    level VARCHAR(20) NOT NULL CHECK (level IN ('state', 'district', 'block', 'village')),
    name VARCHAR(200) NOT NULL,
    parent_id INTEGER REFERENCES admin_boundaries(id),
    state VARCHAR(100),
    district VARCHAR(100),
    block VARCHAR(100),
    boundary GEOGRAPHY(MULTIPOLYGON, 4326) NOT NULL,
    centroid GEOGRAPHY(POINT, 4326),
    area_sqkm DOUBLE PRECISION,
    population INTEGER,
    metadata JSONB,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

COMMENT ON TABLE admin_boundaries IS 'Administrative boundaries from Survey of India / Census data';

CREATE INDEX idx_admin_boundaries_geom ON admin_boundaries USING GIST(boundary);
CREATE INDEX idx_admin_boundaries_centroid ON admin_boundaries USING GIST(centroid);
CREATE INDEX idx_admin_boundaries_level ON admin_boundaries(level);
CREATE INDEX idx_admin_boundaries_state_district ON admin_boundaries(state, district);
CREATE INDEX idx_admin_boundaries_parent ON admin_boundaries(parent_id);

-- ============================================================================

-- NDMA Hazard Zones
CREATE TABLE IF NOT EXISTS ndma_hazard_zones (
    id SERIAL PRIMARY KEY,
    hazard_type VARCHAR(50) NOT NULL CHECK (hazard_type IN ('flood', 'landslide', 'earthquake', 'cyclone', 'drought')),
    zone_level VARCHAR(20) NOT NULL CHECK (zone_level IN ('very_high', 'high', 'moderate', 'low')),
    state VARCHAR(100),
    district VARCHAR(100),
    zone_geometry GEOGRAPHY(MULTIPOLYGON, 4326) NOT NULL,
    area_sqkm DOUBLE PRECISION,
    population_affected INTEGER,
    source VARCHAR(100),
    published_date DATE,
    metadata JSONB,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

COMMENT ON TABLE ndma_hazard_zones IS 'NDMA hazard susceptibility zones';

CREATE INDEX idx_hazard_zones_geom ON ndma_hazard_zones USING GIST(zone_geometry);
CREATE INDEX idx_hazard_zones_type ON ndma_hazard_zones(hazard_type, zone_level);
CREATE INDEX idx_hazard_zones_district ON ndma_hazard_zones(state, district);

-- ============================================================================
-- TIME-SERIES TABLES (TimescaleDB Hypertables)
-- ============================================================================

-- CWC River Gauge Readings
CREATE TABLE IF NOT EXISTS cwc_gauge_readings (
    time TIMESTAMPTZ NOT NULL,
    station_id VARCHAR(50) NOT NULL,
    water_level_m DOUBLE PRECISION,
    discharge_cumecs DOUBLE PRECISION,
    velocity_mps DOUBLE PRECISION,
    temperature_c DOUBLE PRECISION,
    quality_flag SMALLINT DEFAULT 1 CHECK (quality_flag IN (1, 2, 3)),
    is_flood_warning BOOLEAN DEFAULT FALSE,
    metadata JSONB,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    FOREIGN KEY (station_id) REFERENCES cwc_gauge_stations(station_id) ON DELETE CASCADE
);

COMMENT ON TABLE cwc_gauge_readings IS 'Time-series river gauge readings from CWC';
COMMENT ON COLUMN cwc_gauge_readings.quality_flag IS '1=good, 2=questionable, 3=bad';

-- Convert to hypertable (partitioned by time)
SELECT create_hypertable('cwc_gauge_readings', 'time', if_not_exists => TRUE);

-- Indexes
CREATE INDEX idx_cwc_readings_station_time ON cwc_gauge_readings (station_id, time DESC);
CREATE INDEX idx_cwc_readings_flood_warning ON cwc_gauge_readings (is_flood_warning, time DESC) WHERE is_flood_warning = TRUE;

-- Continuous aggregate: Hourly averages
CREATE MATERIALIZED VIEW IF NOT EXISTS cwc_gauge_hourly
WITH (timescaledb.continuous) AS
SELECT
    time_bucket('1 hour', time) AS bucket,
    station_id,
    AVG(water_level_m) AS avg_water_level,
    MAX(water_level_m) AS max_water_level,
    MIN(water_level_m) AS min_water_level,
    AVG(discharge_cumecs) AS avg_discharge,
    COUNT(*) AS sample_count
FROM cwc_gauge_readings
GROUP BY bucket, station_id
WITH NO DATA;

-- Refresh policy
SELECT add_continuous_aggregate_policy('cwc_gauge_hourly',
    start_offset => INTERVAL '3 hours',
    end_offset => INTERVAL '1 hour',
    schedule_interval => INTERVAL '1 hour',
    if_not_exists => TRUE
);

-- Retention policy: Keep raw data for 2 years
SELECT add_retention_policy('cwc_gauge_readings', INTERVAL '730 days', if_not_exists => TRUE);

-- Compression policy: Compress data older than 30 days
ALTER TABLE cwc_gauge_readings SET (
    timescaledb.compress,
    timescaledb.compress_segmentby = 'station_id',
    timescaledb.compress_orderby = 'time DESC'
);

SELECT add_compression_policy('cwc_gauge_readings', INTERVAL '30 days', if_not_exists => TRUE);

-- ============================================================================

-- IMD Rainfall Data
CREATE TABLE IF NOT EXISTS imd_rainfall_data (
    time TIMESTAMPTZ NOT NULL,
    station_id VARCHAR(50),
    grid_lat DOUBLE PRECISION,
    grid_lon DOUBLE PRECISION,
    location GEOGRAPHY(POINT, 4326),
    rainfall_mm DOUBLE PRECISION NOT NULL,
    data_type VARCHAR(20) CHECK (data_type IN ('station', 'gridded', 'satellite')),
    quality_flag SMALLINT DEFAULT 1 CHECK (quality_flag IN (1, 2, 3)),
    metadata JSONB,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

COMMENT ON TABLE imd_rainfall_data IS 'Time-series rainfall data from IMD';

SELECT create_hypertable('imd_rainfall_data', 'time', if_not_exists => TRUE);

CREATE INDEX idx_imd_rainfall_station_time ON imd_rainfall_data (station_id, time DESC);
CREATE INDEX idx_imd_rainfall_location ON imd_rainfall_data USING GIST(location);
CREATE INDEX idx_imd_rainfall_grid ON imd_rainfall_data (grid_lat, grid_lon, time DESC);

-- Continuous aggregate: Daily rainfall totals
CREATE MATERIALIZED VIEW IF NOT EXISTS imd_rainfall_daily
WITH (timescaledb.continuous) AS
SELECT
    time_bucket('1 day', time) AS bucket,
    station_id,
    grid_lat,
    grid_lon,
    SUM(rainfall_mm) AS total_rainfall,
    MAX(rainfall_mm) AS max_rainfall,
    COUNT(*) AS sample_count
FROM imd_rainfall_data
GROUP BY bucket, station_id, grid_lat, grid_lon
WITH NO DATA;

SELECT add_continuous_aggregate_policy('imd_rainfall_daily',
    start_offset => INTERVAL '7 days',
    end_offset => INTERVAL '1 day',
    schedule_interval => INTERVAL '1 day',
    if_not_exists => TRUE
);

-- Retention: Keep 5 years
SELECT add_retention_policy('imd_rainfall_data', INTERVAL '1825 days', if_not_exists => TRUE);

-- Compression
ALTER TABLE imd_rainfall_data SET (
    timescaledb.compress,
    timescaledb.compress_segmentby = 'station_id',
    timescaledb.compress_orderby = 'time DESC'
);

SELECT add_compression_policy('imd_rainfall_data', INTERVAL '90 days', if_not_exists => TRUE);

-- ============================================================================
-- DEM (DIGITAL ELEVATION MODEL) STORAGE
-- ============================================================================

-- DEM Tiles (Raster Storage)
CREATE TABLE IF NOT EXISTS dem_tiles (
    id SERIAL PRIMARY KEY,
    tile_name VARCHAR(100) NOT NULL UNIQUE,
    source VARCHAR(50) NOT NULL CHECK (source IN ('SRTM', 'CartoDEM')),
    resolution_m INTEGER NOT NULL CHECK (resolution_m IN (10, 30, 90)),
    tile_bounds GEOGRAPHY(POLYGON, 4326) NOT NULL,
    min_lat DOUBLE PRECISION,
    max_lat DOUBLE PRECISION,
    min_lon DOUBLE PRECISION,
    max_lon DOUBLE PRECISION,
    min_elevation_m DOUBLE PRECISION,
    max_elevation_m DOUBLE PRECISION,
    raster_data RASTER,
    file_path TEXT,
    tile_size_kb INTEGER,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

COMMENT ON TABLE dem_tiles IS 'Digital Elevation Model tiles from SRTM/CartoDEM';

CREATE INDEX idx_dem_tiles_bounds ON dem_tiles USING GIST(tile_bounds);
CREATE INDEX idx_dem_tiles_source ON dem_tiles(source, resolution_m);
CREATE INDEX idx_dem_tiles_raster ON dem_tiles USING GIST(ST_ConvexHull(raster_data));

-- ============================================================================

-- Precomputed DEM Derived Data (for performance)
CREATE TABLE IF NOT EXISTS dem_derived_data (
    id SERIAL PRIMARY KEY,
    tile_id INTEGER REFERENCES dem_tiles(id) ON DELETE CASCADE,
    location GEOGRAPHY(POINT, 4326) NOT NULL,
    latitude DOUBLE PRECISION,
    longitude DOUBLE PRECISION,
    elevation_m DOUBLE PRECISION,
    slope_degrees DOUBLE PRECISION,
    aspect_degrees DOUBLE PRECISION,
    curvature DOUBLE PRECISION,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

COMMENT ON TABLE dem_derived_data IS 'Precomputed slope, aspect, and curvature for fast queries';

CREATE INDEX idx_dem_derived_location ON dem_derived_data USING GIST(location);
CREATE INDEX idx_dem_derived_slope ON dem_derived_data(slope_degrees);
CREATE INDEX idx_dem_derived_tile ON dem_derived_data(tile_id);

-- ============================================================================
-- HELPER FUNCTIONS
-- ============================================================================

-- Function to get nearest gauge station
CREATE OR REPLACE FUNCTION get_nearest_gauge_station(
    lat DOUBLE PRECISION,
    lon DOUBLE PRECISION,
    max_distance_km DOUBLE PRECISION DEFAULT 50
)
RETURNS TABLE (
    station_id VARCHAR,
    station_name VARCHAR,
    river_name VARCHAR,
    distance_km DOUBLE PRECISION
) AS $$
BEGIN
    RETURN QUERY
    SELECT
        s.station_id,
        s.station_name,
        s.river_name,
        ST_Distance(s.location, ST_SetSRID(ST_MakePoint(lon, lat), 4326)::geography) / 1000 AS distance_km
    FROM cwc_gauge_stations s
    WHERE s.status = 'active'
    AND ST_DWithin(s.location, ST_SetSRID(ST_MakePoint(lon, lat), 4326)::geography, max_distance_km * 1000)
    ORDER BY distance_km
    LIMIT 1;
END;
$$ LANGUAGE plpgsql;

-- Function to get elevation at point
CREATE OR REPLACE FUNCTION get_elevation_at_point(
    lat DOUBLE PRECISION,
    lon DOUBLE PRECISION
)
RETURNS DOUBLE PRECISION AS $$
DECLARE
    elevation DOUBLE PRECISION;
BEGIN
    SELECT ST_Value(raster_data, ST_Transform(ST_SetSRID(ST_MakePoint(lon, lat), 4326), ST_SRID(raster_data)))
    INTO elevation
    FROM dem_tiles
    WHERE ST_Intersects(tile_bounds, ST_SetSRID(ST_MakePoint(lon, lat), 4326)::geography)
    ORDER BY resolution_m ASC
    LIMIT 1;
    
    RETURN elevation;
END;
$$ LANGUAGE plpgsql;

-- ============================================================================
-- GRANTS (Adjust based on your user roles)
-- ============================================================================

-- Grant read access to application user
-- GRANT SELECT ON ALL TABLES IN SCHEMA public TO raksh_app_user;
-- GRANT EXECUTE ON ALL FUNCTIONS IN SCHEMA public TO raksh_app_user;

-- ============================================================================
-- SAMPLE DATA (for testing)
-- ============================================================================

-- Insert sample CWC station
INSERT INTO cwc_gauge_stations (station_id, station_name, river_name, basin_name, state, district, location, latitude, longitude, danger_level_m, warning_level_m)
VALUES
    ('CWC_TG_001', 'Tehri Dam', 'Bhagirathi', 'Ganga', 'Uttarakhand', 'Tehri Garhwal', ST_SetSRID(ST_MakePoint(78.4804, 30.3753), 4326)::geography, 30.3753, 78.4804, 850.0, 845.0),
    ('CWC_TG_002', 'Rishikesh Barrage', 'Ganga', 'Ganga', 'Uttarakhand', 'Dehradun', ST_SetSRID(ST_MakePoint(78.2676, 30.0869), 4326)::geography, 30.0869, 78.2676, 345.0, 340.0)
ON CONFLICT (station_id) DO NOTHING;

-- Insert sample IMD station
INSERT INTO imd_rainfall_stations (station_id, station_name, state, district, location, latitude, longitude, station_type)
VALUES
    ('IMD_TG_001', 'Tehri', 'Uttarakhand', 'Tehri Garhwal', ST_SetSRID(ST_MakePoint(78.4804, 30.3753), 4326)::geography, 30.3753, 78.4804, 'automatic'),
    ('IMD_TG_002', 'Rishikesh', 'Uttarakhand', 'Dehradun', ST_SetSRID(ST_MakePoint(78.2676, 30.0869), 4326)::geography, 30.0869, 78.2676, 'automatic')
ON CONFLICT (station_id) DO NOTHING;

COMMENT ON DATABASE rakshdhara IS 'RakshaDhara Disaster Intelligence Platform - Real Dataset Integration';
