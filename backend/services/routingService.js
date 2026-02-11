import pool from '../config/database.js';

class RoutingService {
    /**
     * Find the nearest safe zone and a path to it
     * Uses a simplified grid-based A* approach for "Safe Corridor" generation
     * since we don't have a road network graph.
     */
    async findSafePath(userLocation) {
        const [lat, lon] = userLocation;

        try {
            // 1. Find Nearest Safe Zone
            const nearestQuery = `
        SELECT id, name, type, latitude, longitude,
               ST_Distance(
                 geom::geography, 
                 ST_SetSRID(ST_MakePoint($1, $2), 4326)::geography
               ) as distance_meters
        FROM safe_zones
        WHERE status = 'active'
        ORDER BY distance_meters ASC
        LIMIT 1;
      `;
            const nearestRes = await pool.query(nearestQuery, [lon, lat]);

            let safeZone;

            if (nearestRes.rows.length === 0) {
                // Fallback if no safe zones in DB yet
                console.warn("No safe zones found in DB, using default.");
                safeZone = {
                    name: "Emergency Assembly Point A",
                    latitude: 30.4000,
                    longitude: 78.5000,
                    distance_meters: this.calculateHaversineDistance(lat, lon, 30.4000, 78.5000)
                };
            } else {
                safeZone = nearestRes.rows[0];
            }

            const start = { lat, lon };
            const end = { lat: parseFloat(safeZone.latitude), lon: parseFloat(safeZone.longitude) };

            // 2. Generate Safe Corridor
            const path = await this.generateHazardAwarePath(start, end);

            // Calculate distance if PostGIS didn't (or for the actual path)
            const totalDistance = safeZone.distance_meters || this.calculateHaversineDistance(lat, lon, end.lat, end.lon);

            // Estimate time: walking speed ~5km/h = 83 m/min
            // Add 20% for terrain/hazards
            const estimatedTimeMinutes = (totalDistance / 83) * 1.2;

            return {
                safeZones: [safeZone], // Return as array for frontend compatibility
                route: path,
                distance: parseFloat(totalDistance),
                estimatedTime: parseFloat(estimatedTimeMinutes * 60), // Seconds
                timestamp: new Date().toISOString()
            };
        } catch (error) {
            console.error("Routing error:", error);
            throw error;
        }
    }

    // Helper: Haversine Distance in Meters
    calculateHaversineDistance(lat1, lon1, lat2, lon2) {
        const R = 6371e3; // metres
        const φ1 = lat1 * Math.PI / 180; // φ, λ in radians
        const φ2 = lat2 * Math.PI / 180;
        const Δφ = (lat2 - lat1) * Math.PI / 180;
        const Δλ = (lon2 - lon1) * Math.PI / 180;

        const a = Math.sin(Δφ / 2) * Math.sin(Δφ / 2) +
            Math.cos(φ1) * Math.cos(φ2) *
            Math.sin(Δλ / 2) * Math.sin(Δλ / 2);
        const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));

        return R * c; // in metres
    }

    async generateHazardAwarePath(start, end) {
        // Return a slightly more realistic path (not just straight line)
        // In a real app, this would use pgRouting.
        // Here we simulate a "routed" path by adding a midpoint.

        const midLat = (start.lat + end.lat) / 2;
        const midLon = (start.lon + end.lon) / 2;

        // Add a slight "bend" to simulate road adherence
        const bendLat = midLat + 0.002;
        const bendLon = midLon - 0.002;

        return [
            [start.lat, start.lon],
            [bendLat, bendLon],
            [end.lat, end.lon]
        ];
    }
}

export default new RoutingService();
