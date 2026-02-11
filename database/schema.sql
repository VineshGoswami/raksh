-- RakshaDhara Database Schema
-- PostgreSQL with PostGIS extension

-- Enable PostGIS extension
CREATE EXTENSION IF NOT EXISTS postgis;

-- Drop tables if they exist to ensure clean state
DROP TABLE IF EXISTS resource_deployment CASCADE;
DROP TABLE IF EXISTS rainfall_current CASCADE;
DROP TABLE IF EXISTS alerts CASCADE;
DROP TABLE IF EXISTS aggregated_metrics CASCADE;
DROP TABLE IF EXISTS lidar_tiles CASCADE;
DROP TABLE IF EXISTS catchment_characteristics CASCADE;
DROP TABLE IF EXISTS landslide_incidents CASCADE;
DROP TABLE IF EXISTS landslide_susceptibility CASCADE;
DROP TABLE IF EXISTS flood_risk CASCADE;
DROP TABLE IF EXISTS rainfall_district_normal CASCADE;
DROP TABLE IF EXISTS rainfall_historical CASCADE;
DROP TABLE IF EXISTS regions_config CASCADE;

-- Regions configuration table
CREATE TABLE regions_config (
    id SERIAL PRIMARY KEY,
    region_code VARCHAR(50) UNIQUE NOT NULL,
    region_name VARCHAR(255) NOT NULL,
    boundary GEOMETRY(POLYGON, 4326),
    config_data JSONB,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Historical rainfall data (1901-2015)
CREATE TABLE rainfall_historical (
    id SERIAL PRIMARY KEY,
    subdivision VARCHAR(100),
    year INTEGER,
    jan DECIMAL(10,2),
    feb DECIMAL(10,2),
    mar DECIMAL(10,2),
    apr DECIMAL(10,2),
    may DECIMAL(10,2),
    jun DECIMAL(10,2),
    jul DECIMAL(10,2),
    aug DECIMAL(10,2),
    sep DECIMAL(10,2),
    oct DECIMAL(10,2),
    nov DECIMAL(10,2),
    dec DECIMAL(10,2),
    annual DECIMAL(10,2),
    jan_feb DECIMAL(10,2),
    mar_may DECIMAL(10,2),
    jun_sep DECIMAL(10,2),
    oct_dec DECIMAL(10,2),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_rainfall_historical_year ON rainfall_historical(year);
CREATE INDEX idx_rainfall_historical_subdivision ON rainfall_historical(subdivision);

-- District-wise normal rainfall
CREATE TABLE rainfall_district_normal (
    id SERIAL PRIMARY KEY,
    state_name VARCHAR(100),
    district_name VARCHAR(100),
    jan DECIMAL(10,2),
    feb DECIMAL(10,2),
    mar DECIMAL(10,2),
    apr DECIMAL(10,2),
    may DECIMAL(10,2),
    jun DECIMAL(10,2),
    jul DECIMAL(10,2),
    aug DECIMAL(10,2),
    sep DECIMAL(10,2),
    oct DECIMAL(10,2),
    nov DECIMAL(10,2),
    dec DECIMAL(10,2),
    annual DECIMAL(10,2),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_rainfall_district_state ON rainfall_district_normal(state_name);
CREATE INDEX idx_rainfall_district_name ON rainfall_district_normal(district_name);

-- Flood risk dataset
CREATE TABLE flood_risk (
    id SERIAL PRIMARY KEY,
    state VARCHAR(100),
    district VARCHAR(100),
    location VARCHAR(255),
    latitude DECIMAL(10,6),
    longitude DECIMAL(10,6),
    geom GEOMETRY(POINT, 4326),
    flood_probability DECIMAL(5,2),
    risk_level VARCHAR(20),
    population_affected INTEGER,
    infrastructure_risk VARCHAR(50),
    historical_floods INTEGER,
    monsoon_vulnerability DECIMAL(5,2),
    drainage_capacity VARCHAR(50),
    elevation_m DECIMAL(10,2),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_flood_risk_geom ON flood_risk USING GIST(geom);
CREATE INDEX idx_flood_risk_district ON flood_risk(district);
CREATE INDEX idx_flood_risk_level ON flood_risk(risk_level);

-- Landslide susceptibility data
CREATE TABLE landslide_susceptibility (
    id SERIAL PRIMARY KEY,
    state VARCHAR(100),
    district VARCHAR(100),
    location VARCHAR(255),
    latitude DECIMAL(10,6),
    longitude DECIMAL(10,6),
    geom GEOMETRY(POINT, 4326),
    susceptibility_level VARCHAR(20),
    slope_angle DECIMAL(5,2),
    soil_type VARCHAR(100),
    vegetation_cover VARCHAR(50),
    rainfall_intensity DECIMAL(10,2),
    geological_formation VARCHAR(100),
    risk_score DECIMAL(5,2),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_landslide_geom ON landslide_susceptibility USING GIST(geom);
CREATE INDEX idx_landslide_district ON landslide_susceptibility(district);
CREATE INDEX idx_landslide_level ON landslide_susceptibility(susceptibility_level);

-- Landslide incidents (historical)
CREATE TABLE landslide_incidents (
    id SERIAL PRIMARY KEY,
    state VARCHAR(100),
    district VARCHAR(100),
    location VARCHAR(255),
    incident_date DATE,
    latitude DECIMAL(10,6),
    longitude DECIMAL(10,6),
    geom GEOMETRY(POINT, 4326),
    casualties INTEGER,
    damage_description TEXT,
    trigger_factor VARCHAR(100),
    severity VARCHAR(20),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_landslide_incidents_geom ON landslide_incidents USING GIST(geom);
CREATE INDEX idx_landslide_incidents_date ON landslide_incidents(incident_date);
CREATE INDEX idx_landslide_incidents_district ON landslide_incidents(district);

-- Catchment characteristics
CREATE TABLE catchment_characteristics (
    id SERIAL PRIMARY KEY,
    catchment_id VARCHAR(50) UNIQUE,
    catchment_name VARCHAR(255),
    area_sqkm DECIMAL(10,2),
    perimeter_km DECIMAL(10,2),
    elevation_mean_m DECIMAL(10,2),
    elevation_max_m DECIMAL(10,2),
    elevation_min_m DECIMAL(10,2),
    slope_mean DECIMAL(5,2),
    drainage_density DECIMAL(10,4),
    stream_order INTEGER,
    geom GEOMETRY(POLYGON, 4326),
    metadata JSONB,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_catchment_geom ON catchment_characteristics USING GIST(geom);
CREATE INDEX idx_catchment_id ON catchment_characteristics(catchment_id);

-- LiDAR DEM tiles
CREATE TABLE lidar_tiles (
    id SERIAL PRIMARY KEY,
    tile_name VARCHAR(100) UNIQUE NOT NULL,
    direction VARCHAR(20),
    file_path TEXT,
    bounds GEOMETRY(POLYGON, 4326),
    resolution_m DECIMAL(5,2),
    min_elevation DECIMAL(10,2),
    max_elevation DECIMAL(10,2),
    mean_elevation DECIMAL(10,2),
    file_size_mb DECIMAL(10,2),
    status VARCHAR(20) DEFAULT 'available',
    metadata JSONB,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_lidar_tiles_bounds ON lidar_tiles USING GIST(bounds);
CREATE INDEX idx_lidar_tiles_name ON lidar_tiles(tile_name);

-- Aggregated metrics for dashboard performance
CREATE TABLE aggregated_metrics (
    id SERIAL PRIMARY KEY,
    region_code VARCHAR(50) REFERENCES regions_config(region_code),
    metric_type VARCHAR(50) NOT NULL,
    metric_value DECIMAL(10,2),
    metadata JSONB,
    calculated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_aggregated_metrics_region ON aggregated_metrics(region_code);
CREATE INDEX idx_aggregated_metrics_type ON aggregated_metrics(metric_type);
CREATE INDEX idx_aggregated_metrics_time ON aggregated_metrics(calculated_at);

-- Alerts table
CREATE TABLE alerts (
    id SERIAL PRIMARY KEY,
    alert_type VARCHAR(50) NOT NULL,
    severity VARCHAR(20) NOT NULL,
    title VARCHAR(255) NOT NULL,
    description TEXT,
    location VARCHAR(255),
    latitude DECIMAL(10,6),
    longitude DECIMAL(10,6),
    geom GEOMETRY(POINT, 4326),
    region_code VARCHAR(50) REFERENCES regions_config(region_code),
    status VARCHAR(20) DEFAULT 'active',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    resolved_at TIMESTAMP
);

CREATE INDEX idx_alerts_geom ON alerts USING GIST(geom);
CREATE INDEX idx_alerts_severity ON alerts(severity);
CREATE INDEX idx_alerts_status ON alerts(status);
CREATE INDEX idx_alerts_created ON alerts(created_at);

-- Current rainfall readings (for real-time monitoring)
CREATE TABLE rainfall_current (
    id SERIAL PRIMARY KEY,
    station_id VARCHAR(50),
    station_name VARCHAR(255),
    latitude DECIMAL(10,6),
    longitude DECIMAL(10,6),
    geom GEOMETRY(POINT, 4326),
    intensity_mmhr DECIMAL(10,2),
    cumulative_24h DECIMAL(10,2),
    is_anomaly BOOLEAN DEFAULT FALSE,
    anomaly_percentage DECIMAL(5,2),
    recorded_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_rainfall_current_geom ON rainfall_current USING GIST(geom);
CREATE INDEX idx_rainfall_current_time ON rainfall_current(recorded_at);

-- Resource deployment tracking
CREATE TABLE resource_deployment (
    id SERIAL PRIMARY KEY,
    resource_type VARCHAR(50) NOT NULL,
    resource_name VARCHAR(255),
    total_units INTEGER,
    deployed_units INTEGER,
    available_units INTEGER,
    region_code VARCHAR(50) REFERENCES regions_config(region_code),
    status VARCHAR(20) DEFAULT 'active',
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_resource_region ON resource_deployment(region_code);
CREATE INDEX idx_resource_type ON resource_deployment(resource_type);

-- Function to update updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = CURRENT_TIMESTAMP;
    RETURN NEW;
END;
$$ language 'plpgsql';

-- Triggers for updated_at
CREATE TRIGGER update_regions_config_updated_at BEFORE UPDATE ON regions_config
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_alerts_updated_at BEFORE UPDATE ON alerts
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_resource_deployment_updated_at BEFORE UPDATE ON resource_deployment
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Insert Tehri Garhwal region configuration
INSERT INTO regions_config (region_code, region_name, config_data) VALUES
('tehri-garhwal', 'Tehri Garhwal District', '{
    "state": "Uttarakhand",
    "alert_thresholds": {
        "rainfall_critical_mmhr": 50,
        "rainfall_warning_mmhr": 30,
        "flood_risk_critical": 0.7,
        "landslide_risk_critical": 0.8
    },
    "monitoring_zones": ["Chamba Block", "New Tehri Zone", "Ganges Tributary Point B"],
    "resource_centers": ["NDRF Base Camp", "District Hospital", "Equipment Depot"]
}'::jsonb);
