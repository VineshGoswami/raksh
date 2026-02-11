import express from 'express';
import pool from '../config/database.js';
import riskService from '../services/riskService.js';
import vulnerabilityService from '../services/vulnerabilityService.js';
import routingService from '../services/routingService.js';
import { toggleSimulationMode, getSimulationMode } from '../services/csvIngestionService.js';
import weatherService from '../services/weatherService.js';

const router = express.Router();
const AI_SERVICE_URL = process.env.AI_SERVICE_URL || 'http://localhost:8000';

// System Health endpoint
router.get('/system-health', async (req, res) => {
    try {
        const startTime = Date.now();
        await pool.query('SELECT 1');
        const latency = Date.now() - startTime;

        // Check active sensors (simulated for now)
        const sensorsQuery = await pool.query(
            'SELECT COUNT(*) as active_sensors FROM rainfall_current WHERE recorded_at > NOW() - INTERVAL \'1 hour\''
        );

        res.json({
            status: 'active',
            monitoring: 'AI Monitoring Active',
            latency: `${latency}ms`,
            sensors: {
                active: parseInt(sensorsQuery.rows[0]?.active_sensors || 0),
                total: 50,
                online: true
            },
            timestamp: new Date().toISOString()
        });
    } catch (error) {
        console.error('System health check error:', error);
        res.status(500).json({ error: 'Failed to fetch system health' });
    }
});

// Flood Risk Index endpoint
router.get('/flood-risk', async (req, res) => {
    try {
        const query = `
      SELECT 
        AVG(flood_probability) as avg_risk,
        COUNT(*) FILTER (WHERE risk_level = 'HIGH') as high_risk_count,
        COUNT(*) FILTER (WHERE risk_level = 'CRITICAL') as critical_count
      FROM flood_risk
      WHERE district = 'Tehri Garhwal' OR district IS NULL
    `;

        const result = await pool.query(query);
        const data = result.rows[0];

        const riskIndex = (parseFloat(data.avg_risk || 0) * 100).toFixed(1);

        res.json({
            index: parseFloat(riskIndex),
            level: riskIndex > 70 ? 'HIGH' : riskIndex > 40 ? 'MODERATE' : 'LOW',
            highRiskLocations: parseInt(data.high_risk_count || 0),
            criticalLocations: parseInt(data.critical_count || 0),
            timestamp: new Date().toISOString()
        });
    } catch (error) {
        console.error('Flood risk calculation error:', error);
        res.status(500).json({ error: 'Failed to calculate flood risk' });
    }
});

// Landslide Risk Index endpoint
router.get('/landslide-risk', async (req, res) => {
    try {
        const query = `
      SELECT 
        AVG(risk_score) as avg_risk,
        COUNT(*) FILTER (WHERE susceptibility_level = 'HIGH') as high_risk_count,
        COUNT(*) FILTER (WHERE susceptibility_level = 'VERY HIGH') as very_high_count
      FROM landslide_susceptibility
      WHERE district = 'Tehri Garhwal' OR district IS NULL
    `;

        const result = await pool.query(query);
        const data = result.rows[0];

        const riskIndex = (parseFloat(data.avg_risk || 0) * 10).toFixed(1);

        res.json({
            index: parseFloat(riskIndex),
            level: riskIndex > 7 ? 'HIGH' : riskIndex > 4 ? 'MODERATE' : 'LOW',
            highRiskZones: parseInt(data.high_risk_count || 0),
            veryHighRiskZones: parseInt(data.very_high_count || 0),
            timestamp: new Date().toISOString()
        });
    } catch (error) {
        console.error('Landslide risk calculation error:', error);
        res.status(500).json({ error: 'Failed to calculate landslide risk' });
    }
});

// High-Risk Locations Count endpoint
router.get('/high-risk-locations', async (req, res) => {
    try {
        const query = `
      SELECT COUNT(DISTINCT location) as critical_villages
      FROM (
        SELECT location FROM flood_risk 
        WHERE district = 'Tehri Garhwal' AND risk_level IN ('HIGH', 'CRITICAL')
        UNION
        SELECT location FROM landslide_susceptibility 
        WHERE (district = 'Tehri Garhwal' OR district IS NULL) AND susceptibility_level IN ('HIGH', 'VERY HIGH')
      ) combined
    `;

        const result = await pool.query(query);
        const count = parseInt(result.rows[0]?.critical_villages || 0);

        // Get sample locations
        const locationsQuery = `
      SELECT DISTINCT location
      FROM (
        SELECT location FROM flood_risk 
        WHERE district = 'Tehri Garhwal' AND risk_level IN ('HIGH', 'CRITICAL')
        UNION
        SELECT location FROM landslide_susceptibility 
        WHERE district = 'Tehri Garhwal' AND susceptibility_level IN ('HIGH', 'VERY HIGH')
      ) combined
      LIMIT 3
    `;

        const locations = await pool.query(locationsQuery);

        res.json({
            count,
            locations: locations.rows.map(row => row.location),
            timestamp: new Date().toISOString()
        });
    } catch (error) {
        console.error('High-risk locations error:', error);
        res.status(500).json({ error: 'Failed to fetch high-risk locations' });
    }
});

// Rainfall Intensity endpoint
router.get('/rainfall-intensity', async (req, res) => {
    try {
        const isSimulationMode = getSimulationMode();

        if (!isSimulationMode) {
            const weather = await weatherService.getRealTimeRainfall();
            if (weather) {
                return res.json({
                    current: weather.precipitation.toFixed(1),
                    max: weather.precipitation.toFixed(1),
                    status: weather.precipitation > 50 ? 'Heavy Rain' : weather.precipitation > 1 ? 'Moderate Rain' : 'Normal',
                    source: 'Live Feed',
                    isLive: true,
                    timestamp: new Date().toISOString()
                });
            }
        }

        // Fallback or Simulation: Get current rainfall intensity from DB
        const currentQuery = `
      SELECT 
        AVG(intensity_mmhr) as avg_intensity,
        MAX(intensity_mmhr) as max_intensity,
        COUNT(*) FILTER (WHERE is_anomaly = true) as anomaly_count
      FROM rainfall_current
      WHERE recorded_at > NOW() - INTERVAL '30 minutes'
    `;

        const result = await pool.query(currentQuery);
        const data = result.rows[0];

        let intensity = parseFloat(data.avg_intensity || 0);
        let maxIntensity = parseFloat(data.max_intensity || 0);
        const hasAnomaly = parseInt(data.anomaly_count || 0) > 0;

        // Get trend data (last 6 hours)
        const trendQuery = `
      SELECT 
        DATE_TRUNC('hour', recorded_at) as hour,
        AVG(intensity_mmhr) as avg_intensity
      FROM rainfall_current
      WHERE recorded_at > NOW() - INTERVAL '6 hours'
      GROUP BY hour
      ORDER BY hour
    `;

        const trendResult = await pool.query(trendQuery);
        let trendData = trendResult.rows.map(row => ({
            time: row.hour,
            value: parseFloat(row.avg_intensity).toFixed(1)
        }));

        // SIMULATION: If no data, generate mock values for demo
        if (intensity === 0 && trendData.length === 0) {
            // Generate a base intensity with some random fluctuation
            const baseIntensity = 12.5;
            const trendPoints = 6;
            const now = new Date();

            trendData = [];
            for (let i = trendPoints; i >= 0; i--) {
                const time = new Date(now.getTime() - i * 60 * 60 * 1000);
                const val = Math.max(0, baseIntensity + (Math.random() * 5 - 2.5) + Math.sin(time.getHours()) * 5);
                trendData.push({
                    time: time.toISOString(),
                    value: val.toFixed(1)
                });
            }

            // Set current intensity from the last point
            intensity = parseFloat(trendData[trendData.length - 1].value);
            maxIntensity = intensity + 2.5;
        }

        // SIMULATION: Generate mock sensor data for the grid
        const locations = ['Tehri Dam', 'Chamba', 'Dhanaulti', 'Narendranagar', 'Devprayag', 'Kirtinagar'];
        const sensors = locations.map((loc, i) => {
            // vary slightly around the average intensity
            const variance = (Math.random() * 4) - 2;
            const val = Math.max(0, intensity + variance);
            return {
                id: `SENS-${100 + i}`,
                location: loc,
                value: val.toFixed(1),
                status: val > 50 ? 'Critical' : val > 30 ? 'Warning' : 'Active',
                battery: Math.floor(80 + Math.random() * 20) + '%'
            };
        });

        res.json({
            current: intensity.toFixed(1),
            max: maxIntensity.toFixed(1),
            status: intensity > 50 ? 'Heavy Rain' : intensity > 10 ? 'Moderate Rain' : 'Light Rain',
            anomaly: hasAnomaly,
            trend: trendData,
            sensors: sensors, // New field
            increase: '+2.5mm/hr increase in last 30 mins',
            timestamp: new Date().toISOString()
        });
    } catch (error) {
        console.error('Rainfall intensity error:', error);
        res.status(500).json({ error: 'Failed to fetch rainfall intensity' });
    }
});

// Active Alerts endpoint
router.get('/alerts', async (req, res) => {
    try {
        const query = `
      SELECT 
        id,
        alert_type,
        severity,
        title,
        description,
        location,
        created_at
      FROM alerts
      WHERE status = 'active'
      ORDER BY 
        CASE severity
          WHEN 'CRITICAL' THEN 1
          WHEN 'WARNING' THEN 2
          WHEN 'INFO' THEN 3
        END,
        created_at DESC
      LIMIT 10
    `;

        const result = await pool.query(query);

        const alerts = result.rows.map(row => ({
            id: row.id,
            type: row.alert_type,
            severity: row.severity,
            title: row.title,
            description: row.description,
            location: row.location,
            timestamp: row.created_at,
            timeAgo: getTimeAgo(row.created_at)
        }));

        const countQuery = `
      SELECT 
        COUNT(*) FILTER (WHERE severity = 'CRITICAL') as critical,
        COUNT(*) FILTER (WHERE severity = 'WARNING') as warning,
        COUNT(*) FILTER (WHERE severity = 'INFO') as info
      FROM alerts
      WHERE status = 'active'
    `;

        const countResult = await pool.query(countQuery);

        res.json({
            alerts,
            summary: {
                critical: parseInt(countResult.rows[0]?.critical || 0),
                warning: parseInt(countResult.rows[0]?.warning || 0),
                info: parseInt(countResult.rows[0]?.info || 0),
                total: alerts.length
            },
            timestamp: new Date().toISOString()
        });
    } catch (error) {
        console.error('Alerts fetch error:', error);
        res.status(500).json({ error: 'Failed to fetch alerts' });
    }
});

// Rainfall Trend (24h) endpoint
router.get('/rainfall-trend', async (req, res) => {
    try {
        const query = `
      SELECT 
        DATE_TRUNC('hour', recorded_at) as hour,
        AVG(cumulative_24h) as avg_rainfall
      FROM rainfall_current
      WHERE recorded_at > NOW() - INTERVAL '24 hours'
      GROUP BY hour
      ORDER BY hour
    `;

        const result = await pool.query(query);

        let data = result.rows.map(row => ({
            time: row.hour,
            rainfall: parseFloat(row.avg_rainfall || 0).toFixed(2)
        }));

        // SIMULATION: If no data, generate mock values for demo
        if (data.length === 0) {
            const now = new Date();
            data = [];
            let cumulative = 0;
            for (let i = 23; i >= 0; i--) {
                const time = new Date(now.getTime() - i * 60 * 60 * 1000);
                // Simulate some rain accumulation
                const hourlyRain = Math.random() > 0.7 ? Math.random() * 5 : 0;
                cumulative += hourlyRain;

                data.push({
                    time: time.toISOString(),
                    rainfall: cumulative.toFixed(2)
                });
            }
        }

        res.json({
            title: 'Rainfall Trend (Last 24h)',
            subtitle: 'Average precipitation across monitored zones',
            data,
            timestamp: new Date().toISOString()
        });
    } catch (error) {
        console.error('Rainfall trend error:', error);
        res.status(500).json({ error: 'Failed to fetch rainfall trend' });
    }
});

// Resource Deployment endpoint
router.get('/resources', async (req, res) => {
    try {
        const query = `
      SELECT 
        resource_type,
        resource_name,
        total_units,
        deployed_units,
        available_units
      FROM resource_deployment
      WHERE region_code = 'tehri-garhwal' AND status = 'active'
      ORDER BY resource_type
    `;

        const result = await pool.query(query);

        const resources = result.rows.map(row => ({
            type: row.resource_type,
            name: row.resource_name,
            total: row.total_units,
            deployed: row.deployed_units,
            available: row.available_units,
            utilization: ((row.deployed_units / row.total_units) * 100).toFixed(0)
        }));

        res.json({
            resources,
            timestamp: new Date().toISOString()
        });
    } catch (error) {
        console.error('Resource deployment error:', error);
        res.status(500).json({ error: 'Failed to fetch resource deployment' });
    }
});

// Map Layers endpoint
router.get('/map-layers', async (req, res) => {
    try {
        // Fetch Flood Risk Data
        const floodQuery = `
            SELECT 
                jsonb_build_object(
                    'type', 'FeatureCollection',
                    'features', COALESCE(jsonb_agg(features.feature), '[]'::jsonb)
                )
            FROM (
                SELECT jsonb_build_object(
                    'type', 'Feature',
                    'geometry', ST_AsGeoJSON(geom)::jsonb,
                    'properties', jsonb_build_object(
                        'type', 'flood',
                        'risk_level', risk_level,
                        'location', location,
                        'details', concat('Flood Risk: ', risk_level, ' - ', location)
                    )
                ) AS feature
                FROM flood_risk
                WHERE district = 'Tehri Garhwal' OR district IS NULL
                LIMIT 500
            ) features;
        `;

        // Fetch Landslide Risk Data
        const landslideQuery = `
            SELECT 
                jsonb_build_object(
                    'type', 'FeatureCollection',
                    'features', COALESCE(jsonb_agg(features.feature), '[]'::jsonb)
                )
            FROM (
                SELECT jsonb_build_object(
                    'type', 'Feature',
                    'geometry', ST_AsGeoJSON(geom)::jsonb,
                    'properties', jsonb_build_object(
                        'type', 'landslide',
                        'risk_level', susceptibility_level,
                        'location', location,
                        'details', concat('Landslide Risk: ', susceptibility_level, ' - ', location)
                    )
                ) AS feature
                FROM landslide_susceptibility
                WHERE district = 'Tehri Garhwal' OR district IS NULL
                LIMIT 500
            ) features;
        `;

        const [floodRes, landslideRes] = await Promise.all([
            pool.query(floodQuery),
            pool.query(landslideQuery)
        ]);

        res.json({
            flood: floodRes.rows[0].jsonb_build_object,
            landslide: landslideRes.rows[0].jsonb_build_object
        });
    } catch (error) {
        console.error('Map layers fetch error:', error);
        res.status(500).json({ error: 'Failed to fetch map layers' });
    }
});

// Helper function to calculate time ago
function getTimeAgo(date) {
    const seconds = Math.floor((new Date() - new Date(date)) / 1000);

    if (seconds < 60) return `${seconds}s ago`;
    if (seconds < 3600) return `${Math.floor(seconds / 60)}m ago`;
    if (seconds < 86400) return `${Math.floor(seconds / 3600)}h ago`;
    return `${Math.floor(seconds / 86400)}d ago`;
}

// Risk Prediction endpoint
router.get('/predictions/current', async (req, res) => {
    try {
        const regionCode = req.query.region || 'tehri-garhwal';
        const prediction = await riskService.calculateRisk(regionCode);
        res.json(prediction);
    } catch (error) {
        console.error('Risk prediction error:', error);
        res.status(500).json({ error: 'Failed to generate risk prediction' });
    }
});

// Vulnerability Rankings endpoint
router.get('/vulnerability/rankings', async (req, res) => {
    try {
        const regionCode = req.query.region || 'tehri-garhwal';
        const rankings = await vulnerabilityService.getRankedVulnerabilities(regionCode);
        res.json(rankings);
    } catch (error) {
        console.error('Vulnerability ranking error:', error);
        res.status(500).json({ error: 'Failed to fetch vulnerability rankings' });
    }
});

// Evacuation Route endpoint
router.post('/routes/evacuation', async (req, res) => {
    try {
        const { userLocation } = req.body; // [lat, lon]
        if (!userLocation || !Array.isArray(userLocation)) {
            return res.status(400).json({ error: 'Invalid user location' });
        }

        const result = await routingService.findSafePath(userLocation);
        res.json(result);
    } catch (error) {
        console.error('Evacuation routing error:', error);
        res.status(500).json({ error: 'Failed to generate evacuation route' });
    }
});

// AI Service Proxy Routes
router.post('/ai/train', async (req, res) => {
    try {
        const response = await fetch('http://localhost:8000/train', { method: 'POST' });
        const data = await response.json();
        res.json(data);
    } catch (error) {
        console.error('AI Service training trigger error:', error);
        res.status(500).json({ error: 'AI Service unreachable' });
    }
});

router.get('/ai/status', async (req, res) => {
    try {
        const response = await fetch('http://localhost:8000/training/status');
        const data = await response.json();
        res.json(data);
    } catch (error) {
        // Fallback if AI service is down
        res.json({ is_training: false, progress: 0, current_loss: 0, accuracy: 0 });
    }
});

// Search villages
router.get('/villages', async (req, res) => {
    try {
        const { query } = req.query;
        if (!query || query.length < 2) {
            return res.json([]);
        }

        const result = await pool.query(`
            SELECT name, latitude, longitude, district 
            FROM villages 
            WHERE name ILIKE $1 
            LIMIT 5
        `, [`%${query}%`]);

        res.json(result.rows);
    } catch (error) {
        console.error('Error searching villages:', error);
        res.status(500).json({ error: 'Search failed' });
    }
});

// Broadcast Alert endpoint
router.post('/broadcast-alert', async (req, res) => {
    try {
        const { level, message } = req.body;

        // In a real system, this would trigger SMS/WhatsApp via Twilio/Meta API
        console.log(`📢 ACCIDENT ALERT BROADCAST: [${level}] ${message}`);

        // Simulate processing delay
        await new Promise(resolve => setTimeout(resolve, 1000));

        res.json({
            success: true,
            message: 'Alert broadcasted to 12 agencies and 45,000 registered citizens.',
            timestamp: new Date().toISOString()
        });
    } catch (error) {
        console.error('Broadcast alert error:', error);
        res.status(500).json({ error: 'Failed to broadcast alert' });
    }
});

// Generate Report endpoint
router.post('/generate-report', async (req, res) => {
    try {
        const { type, startDate, endDate } = req.body; // type: 'full-risk' | 'incidents' | 'rainfall' | 'resources'

        console.log(`[REPORT] Generating ${type} report...`);

        let csvContent = '';
        let filename = `report-${type}-${Date.now()}.csv`;

        if (type === 'incidents' || type === 'full-risk') {
            // Fetch Alerts
            const alertsQuery = `
                SELECT created_at, alert_type, severity, location, title, description 
                FROM alerts 
                ORDER BY created_at DESC 
                LIMIT 100
            `;
            const alertsResult = await pool.query(alertsQuery);

            csvContent += '--- INCIDENT LOG ---\n';
            csvContent += 'Timestamp,Type,Severity,Location,Title,Description\n';

            alertsResult.rows.forEach(row => {
                const cleanDesc = row.description ? row.description.replace(/,/g, ' ') : '';
                csvContent += `${new Date(row.created_at).toISOString()},${row.alert_type},${row.severity},${row.location},${row.title},${cleanDesc}\n`;
            });
            csvContent += '\n';
        }

        if (type === 'rainfall' || type === 'full-risk') {
            // Fetch Recent Rainfall Data
            const rainQuery = `
                SELECT recorded_at, station_name, intensity_mmhr, cumulative_24h 
                FROM rainfall_current 
                ORDER BY recorded_at DESC 
                LIMIT 100
            `;
            const rainResult = await pool.query(rainQuery);

            csvContent += '--- RAINFALL DATA ---\n';
            csvContent += 'Timestamp,Location,Intensity (mm/hr),Cumulative 24h (mm)\n';

            rainResult.rows.forEach(row => {
                csvContent += `${new Date(row.recorded_at).toISOString()},${row.station_name},${row.intensity_mmhr},${row.cumulative_24h}\n`;
            });
        }

        // Set headers for file download
        res.setHeader('Content-Type', 'text/csv');
        res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);

        res.status(200).send(csvContent);

    } catch (error) {
        console.error('Generate report error:', error);
        res.status(500).json({ error: 'Failed to generate report' });
    }
});

// Advanced AI Engines Status
router.get('/engines/status', async (req, res) => {
    try {
        const response = await fetch(`${AI_SERVICE_URL}/engines/status`);
        if (!response.ok) {
            throw new Error(`AI Service returned ${response.status}`);
        }
        const data = await response.json();
        res.json(data);
    } catch (error) {
        console.error('Error fetching engine status:', error);
        // Fallback mock data if AI service is down
        res.json([
            {
                name: "Forecast Stabilization Engine",
                status: "Offline",
                metrics: { "ensemble_confidence": 0, "status": "Service Unavailable" },
                last_update: new Date().toISOString()
            }
        ]);
    }
});

// Risk Snapshot for Dashboard
router.get('/risk/snapshot', async (req, res) => {
    try {
        const response = await fetch(`${AI_SERVICE_URL}/risk/snapshot`);
        if (!response.ok) throw new Error('AI Service error');
        const data = await response.json();
        res.json(data);
    } catch (error) {
        // Fallback
        res.json({
            landslide: { location: "Tehri", risk_score: 15, status: "Stable" },
            consensus: { confidence: 85, alert_level: 3, action: "Monitor" }
        });
    }
});

router.post('/simulation/toggle', (req, res) => {
    const { enabled } = req.body;
    const mode = toggleSimulationMode(enabled);
    res.json({ success: true, isSimulationMode: mode });
});

router.get('/simulation/status', (req, res) => {
    res.json({ isSimulationMode: getSimulationMode() });
});

export default router;
