-- Safe Zones and Routing Support

-- Enable pgrouting if available (good practice, though we are using custom grid logic)
CREATE EXTENSION IF NOT EXISTS pgrouting;

-- Safe Zones Table
CREATE TABLE IF NOT EXISTS safe_zones (
    id SERIAL PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    type VARCHAR(50) NOT NULL, -- 'Shelter', 'Hospital', 'Helipad', 'High Ground'
    capacity INTEGER,
    current_occupancy INTEGER DEFAULT 0,
    status VARCHAR(20) DEFAULT 'active',
    latitude DECIMAL(10,6),
    longitude DECIMAL(10,6),
    geom GEOMETRY(POINT, 4326),
    metadata JSONB,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_safe_zones_geom ON safe_zones USING GIST(geom);
CREATE INDEX IF NOT EXISTS idx_safe_zones_type ON safe_zones(type);

-- Insert Mock Safe Zones for Tehri Garhwal
INSERT INTO safe_zones (name, type, capacity, latitude, longitude, geom) VALUES
('Tehri District Hospital', 'Hospital', 500, 30.3800, 78.4800, ST_SetSRID(ST_MakePoint(78.4800, 30.3800), 4326)),
('Chamba Community Center', 'Shelter', 300, 30.3500, 78.4000, ST_SetSRID(ST_MakePoint(78.4000, 30.3500), 4326)),
('New Tehri Stadium', 'High Ground', 2000, 30.3700, 78.4500, ST_SetSRID(ST_MakePoint(78.4500, 30.3700), 4326)),
('Koti Colony Helipad', 'Helipad', 0, 30.4000, 78.5000, ST_SetSRID(ST_MakePoint(78.5000, 30.4000), 4326))
ON CONFLICT DO NOTHING;
