-- Enable PostGIS extension if not already enabled
CREATE EXTENSION IF NOT EXISTS postgis;

-- Create Flood Grid Cells Table
CREATE TABLE IF NOT EXISTS flood_grid_cells (
    id SERIAL PRIMARY KEY,
    geom GEOMETRY(Polygon, 4326) NOT NULL, -- Grid cell geometry (WGS84)
    elevation FLOAT,                       -- Mean evaluation from DEM
    slope FLOAT,                           -- Slope in degrees
    aspect FLOAT,                          -- Flow direction (0-360)
    is_river_adjacent BOOLEAN DEFAULT FALSE,
    water_level FLOAT DEFAULT 0,           -- Dynamic water depth (meters)
    runoff_coefficient FLOAT DEFAULT 0.5,  -- Soil absorption factor
    last_updated TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Create Spatial Index for fast querying
CREATE INDEX IF NOT EXISTS idx_flood_grid_geom ON flood_grid_cells USING GIST (geom);

-- Attribute Indexes for filtering
CREATE INDEX IF NOT EXISTS idx_flood_grid_elevation ON flood_grid_cells (elevation);
CREATE INDEX IF NOT EXISTS idx_flood_grid_water_level ON flood_grid_cells (water_level);
