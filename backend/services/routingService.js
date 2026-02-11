import pool from '../config/database.js';

class RoutingService {
    /**
     * Find the nearest safe zone and a path to it
     * Uses a Grid-based Dijkstra approach for "Hazard-Avoidant Routing"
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
                    name: "Tehri Helipad Safe Zone",
                    latitude: 30.3800,
                    longitude: 78.4800,
                    distance_meters: this.calculateHaversineDistance(lat, lon, 30.3800, 78.4800)
                };
            } else {
                safeZone = nearestRes.rows[0];
            }

            const start = { lat, lon };
            const end = { lat: parseFloat(safeZone.latitude), lon: parseFloat(safeZone.longitude) };

            // 2. Generate Safe Corridor using Dijkstra
            const path = this.runGridDijkstra(start, end);

            // Calculate distance
            const totalDistance = parseFloat(safeZone.distance_meters) || this.calculateHaversineDistance(lat, lon, end.lat, end.lon);

            // Estimate time: walking speed ~5km/h = 83 m/min (= 1.38 m/s)
            // Add 20% for terrain/hazards
            const estimatedTimeSeconds = (totalDistance / 1.38) * 1.2;

            // 3. Generate Google Maps Link
            const googleMapsLink = `https://www.google.com/maps/dir/?api=1&origin=${lat},${lon}&destination=${end.lat},${end.lon}&travelmode=walking`;

            return {
                safeZones: [safeZone],
                route: path,
                distance: totalDistance, // Meters (Number)
                estimatedTime: estimatedTimeSeconds, // Seconds (Number)
                destination: safeZone.name || "Safe Zone",
                googleMapsLink,
                timestamp: new Date().toISOString()
            };
        } catch (error) {
            console.error("Routing error:", error);
            throw error;
        }
    }

    // Dijkstra Algorithm on a synthetic grid
    runGridDijkstra(start, end) {
        // Grid setup
        const gridSize = 20; // 20x20 grid for demo performance
        const latStep = (end.lat - start.lat) / gridSize;
        const lonStep = (end.lon - start.lon) / gridSize;

        // Priority Queue (Simple array implementation for readability)
        const queue = [{ lat: start.lat, lon: start.lon, cost: 0, path: [[start.lat, start.lon]] }];
        const visited = new Set();

        // Simulating Hazards (Random high-cost zones)
        const hazards = new Set();
        for (let i = 0; i < 5; i++) {
            const hLat = start.lat + latStep * Math.floor(Math.random() * gridSize);
            const hLon = start.lon + lonStep * Math.floor(Math.random() * gridSize);
            hazards.add(`${hLat.toFixed(4)},${hLon.toFixed(4)}`);
        }

        let bestPath = null;
        let minCost = Infinity;

        // Limit iterations to prevent timeouts in demo
        let iterations = 0;
        const maxIterations = 500;

        while (queue.length > 0 && iterations < maxIterations) {
            iterations++;
            // Sort to simulate Priority Queue extract-min
            queue.sort((a, b) => a.cost - b.cost);
            const current = queue.shift();

            const key = `${current.lat.toFixed(4)},${current.lon.toFixed(4)}`;
            if (visited.has(key)) continue;
            visited.add(key);

            // Check if reached destination (within 1 step radius)
            const distToEnd = Math.sqrt(Math.pow(current.lat - end.lat, 2) + Math.pow(current.lon - end.lon, 2));
            if (distToEnd < Math.sqrt(latStep * latStep + lonStep * lonStep)) {
                if (current.cost < minCost) {
                    minCost = current.cost;
                    bestPath = [...current.path, [end.lat, end.lon]];
                }
                break; // Found optimal path
            }

            // Neighbors (8 directions)
            const directions = [
                [0, 1], [0, -1], [1, 0], [-1, 0],
                [1, 1], [1, -1], [-1, 1], [-1, -1]
            ];

            for (const [dLat, dLon] of directions) {
                const nextLat = current.lat + dLat * latStep;
                const nextLon = current.lon + dLon * lonStep;
                const nextKey = `${nextLat.toFixed(4)},${nextLon.toFixed(4)}`;

                if (visited.has(nextKey)) continue;

                // Base movement cost
                let weight = 1;
                // Hazard penalty
                if (hazards.has(nextKey)) weight = 50;

                const newCost = current.cost + weight;
                queue.push({
                    lat: nextLat,
                    lon: nextLon,
                    cost: newCost,
                    path: [...current.path, [nextLat, nextLon]]
                });
            }
        }

        return bestPath || [[start.lat, start.lon], [end.lat, end.lon]]; // Fallback to direct line
    }

    // Helper: Haversine Distance in Meters
    calculateHaversineDistance(lat1, lon1, lat2, lon2) {
        const R = 6371e3;
        const φ1 = lat1 * Math.PI / 180;
        const φ2 = lat2 * Math.PI / 180;
        const Δφ = (lat2 - lat1) * Math.PI / 180;
        const Δλ = (lon2 - lon1) * Math.PI / 180;

        const a = Math.sin(Δφ / 2) * Math.sin(Δφ / 2) +
            Math.cos(φ1) * Math.cos(φ2) *
            Math.sin(Δλ / 2) * Math.sin(Δλ / 2);
        const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));

        return R * c;
    }

    async generateHazardAwarePath(start, end) {
        return this.runGridDijkstra(start, end);
    }
}

export default new RoutingService();
