-- Simplified Real Datasets Schema (without TimescaleDB for now)
-- This creates the basic tables needed for CWC and IMD data

-- Enable PostGIS
CREATE EXTENSION IF NOT EXISTS postgis;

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
    status VARCHAR(20) DEFAULT 'active',
    metadata JSONB,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_cwc_stations_location ON cwc_gauge_stations USING GIST(location);
CREATE INDEX IF NOT EXISTS idx_cwc_stations_river ON cwc_gauge_stations(river_name);

-- CWC River Gauge Readings
CREATE TABLE IF NOT EXISTS cwc_gauge_readings (
    id SERIAL PRIMARY KEY,
    time TIMESTAMPTZ NOT NULL,
    station_id VARCHAR(50) NOT NULL,
    water_level_m DOUBLE PRECISION,
    discharge_cumecs DOUBLE PRECISION,
    velocity_mps DOUBLE PRECISION,
    temperature_c DOUBLE PRECISION,
    quality_flag SMALLINT DEFAULT 1,
    is_flood_warning BOOLEAN DEFAULT FALSE,
    metadata JSONB,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    FOREIGN KEY (station_id) REFERENCES cwc_gauge_stations(station_id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_cwc_readings_station_time ON cwc_gauge_readings (station_id, time DESC);
CREATE INDEX IF NOT EXISTS idx_cwc_readings_time ON cwc_gauge_readings (time DESC);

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
    station_type VARCHAR(50),
    operational_since DATE,
    status VARCHAR(20) DEFAULT 'active',
    metadata JSONB,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_imd_stations_location ON imd_rainfall_stations USING GIST(location);

-- IMD Rainfall Data
CREATE TABLE IF NOT EXISTS imd_rainfall_data (
    id SERIAL PRIMARY KEY,
    time TIMESTAMPTZ NOT NULL,
    station_id VARCHAR(50),
    grid_lat DOUBLE PRECISION,
    grid_lon DOUBLE PRECISION,
    location GEOGRAPHY(POINT, 4326),
    rainfall_mm DOUBLE PRECISION NOT NULL,
    data_type VARCHAR(20),
    quality_flag SMALLINT DEFAULT 1,
    metadata JSONB,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_imd_rainfall_station_time ON imd_rainfall_data (station_id, time DESC);
CREATE INDEX IF NOT EXISTS idx_imd_rainfall_location ON imd_rainfall_data USING GIST(location);
CREATE INDEX IF NOT EXISTS idx_imd_rainfall_time ON imd_rainfall_data (time DESC);

-- Admin Boundaries
CREATE TABLE IF NOT EXISTS admin_boundaries (
    id SERIAL PRIMARY KEY,
    level VARCHAR(20) NOT NULL,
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

CREATE INDEX IF NOT EXISTS idx_admin_boundaries_geom ON admin_boundaries USING GIST(boundary);
CREATE INDEX IF NOT EXISTS idx_admin_boundaries_level ON admin_boundaries(level);
