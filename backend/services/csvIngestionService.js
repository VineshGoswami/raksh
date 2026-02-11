import fs from 'fs';
import path from 'path';
import csv from 'csv-parser';
import { sendAlert } from './alertService.js';
import weatherService from './weatherService.js';

let socketIO = null;
const DATA_INTERVAL = 5000;
let IS_SIMULATION_MODE = false;

let floodData = [];
let landslideData = [];
let currentIndex = 0;
let stormCells = []; // Array of { id, lat, lon, intensity, radius }

const VILLAGES = [
    { name: "Ghantiali", lat: 30.38, lon: 78.43 },
    { name: "Dhauntri", lat: 30.45, lon: 78.52 },
    { name: "Madan Negi", lat: 30.32, lon: 78.41 },
    { name: "Chamba", lat: 30.34, lon: 78.39 },
    { name: "Lambgaon", lat: 30.48, lon: 78.55 },
    { name: "Kotaldhar", lat: 30.36, lon: 78.46 },
    { name: "Pokhari", lat: 30.41, lon: 78.49 }
];

const updateStormCells = (isLive, liveRainfall) => {
    // If we are in Live mode and there is no rain, clear everything immediately
    if (isLive && liveRainfall <= 0 && !IS_SIMULATION_MODE) {
        stormCells = [];
        return;
    }

    if (!IS_SIMULATION_MODE && !isLive) {
        stormCells = [];
        return;
    }

    // Initialize if empty or mode changed
    if (stormCells.length === 0) {
        const count = IS_SIMULATION_MODE ? 4 : (liveRainfall > 0 ? 2 : 0);

        // Final guard: if rain is 0 and we aren't simulating, don't create cells
        if (count === 0) return;

        for (let i = 0; i < count; i++) {
            stormCells.push({
                id: `STORM-${i}`,
                lat: 30.37 + (Math.random() * 0.4 - 0.2),
                lon: 78.48 + (Math.random() * 0.4 - 0.2),
                intensity: IS_SIMULATION_MODE ? 40 + Math.random() * 60 : liveRainfall * (0.8 + Math.random() * 0.4),
                radius: IS_SIMULATION_MODE ? 0.05 + Math.random() * 0.1 : 0.02 + Math.random() * 0.05
            });
        }
    }

    // Drift cells
    stormCells = stormCells.map(cell => ({
        ...cell,
        lat: cell.lat + (Math.random() * 0.004 - 0.002),
        lon: cell.lon + (Math.random() * 0.004 - 0.002),
        intensity: Math.max(0, cell.intensity + (Math.random() * 4 - 2))
    }));
};

// Load CSV Data
const loadData = () => {
    const projectRoot = path.join(process.cwd(), '..');

    // Load Flood Data
    fs.createReadStream(path.join(projectRoot, 'flood_risk_dataset_india.csv'))
        .pipe(csv())
        .on('data', (row) => floodData.push(row))
        .on('end', () => console.log(`✅ Loaded ${floodData.length} flood records`));

    // Load Landslide Data
    fs.createReadStream(path.join(projectRoot, 'landslide.csv'))
        .pipe(csv())
        .on('data', (row) => landslideData.push(row))
        .on('end', () => console.log(`✅ Loaded ${landslideData.length} landslide records`));
};

export const startRealtimeDataStream = (io) => {
    socketIO = io;
    loadData();

    setInterval(async () => {
        if (floodData.length === 0 || landslideData.length === 0) return;

        // Fetch Live Weather Data if not in simulation mode
        let liveRainfall = 0;
        let isLive = false;
        if (!IS_SIMULATION_MODE) {
            const weather = await weatherService.getRealTimeRainfall();
            if (weather) {
                liveRainfall = weather.precipitation;
                isLive = true;
            }
        }

        const uttarakhandDistricts = [
            "Tehri Garhwal", "Chamoli", "Rudraprayag", "Uttarkashi",
            "Pithoragarh", "Dehradun", "Pauri Garhwal", "Almora",
            "Champawat", "Nainital", "Bageshwar", "Haridwar"
        ];

        let maxRainfall = 0;
        let criticalFloodData = null;
        let criticalLandslideData = null;

        // Loop through ALL districts
        uttarakhandDistricts.forEach((districtName, i) => {
            const floodRowIndex = (currentIndex + i * 5) % floodData.length;
            const landslideRowIndex = (currentIndex + i * 5) % landslideData.length;

            const floodRow = floodData[floodRowIndex];
            const landslideRow = landslideData[landslideRowIndex];

            const currentDistrictRainfall = isLive ? liveRainfall : parseFloat(floodRow['Rainfall (mm)']);

            const floodRisk = {
                timestamp: new Date().toISOString(),
                location: { lat: parseFloat(floodRow.Latitude), lon: parseFloat(floodRow.Longitude) },
                district: districtName,
                rainfall: currentDistrictRainfall,
                waterLevel: parseFloat(floodRow['Water Level (m)']),
                riskScore: (currentDistrictRainfall / 100) * 80,
                type: 'FLOOD_SENSOR'
            };

            if (!isLive) {
                floodRisk.riskScore = parseFloat(floodRow['Flood Probability']) * 100;
            }

            const landslideRisk = {
                timestamp: new Date().toISOString(),
                location: { lat: parseFloat(landslideRow.Latitude), lon: parseFloat(landslideRow.Longitude) },
                city: districtName,
                riskScore: parseFloat(landslideRow['Landslide Probability']) * 100,
                type: 'LANDSLIDE_SENSOR'
            };

            if (floodRisk.rainfall > maxRainfall) {
                maxRainfall = floodRisk.rainfall;
            }

            if (floodRisk.riskScore > 80) criticalFloodData = floodRisk;
            if (landslideRisk.riskScore > 75) criticalLandslideData = landslideRisk;

            socketIO.emit('dashboard:realtime_update', {
                flood: floodRisk,
                landslide: landslideRisk
            });
        });

        currentIndex++;

        updateStormCells(isLive, liveRainfall);

        // Calculate Impacted Villages
        const impactedVillages = VILLAGES.filter(village => {
            return stormCells.some(cell => {
                const dist = Math.sqrt(Math.pow(village.lat - cell.lat, 2) + Math.pow(village.lon - cell.lon, 2));
                return dist < cell.radius;
            });
        }).map(v => v.name);

        // Emit Rainfall Data
        socketIO.emit('dashboard:rainfall', {
            current: maxRainfall.toFixed(1),
            timestamp: new Date().toISOString(),
            status: maxRainfall > 50 ? 'Heavy Rain' : maxRainfall > 1 ? 'Moderate Rain' : 'Normal',
            increase: isLive ? 'Live' : 'Simulation',
            anomaly: maxRainfall > 150,
            isLive: isLive,
            stormCells: stormCells,
            impactedVillages: impactedVillages // New field for differentiation
        });

        // Emit Raw Telemetry for Analytica
        const telemetry = Array.from({ length: 5 }, () => ({
            id: `SN-${Math.floor(Math.random() * 9000) + 1000}`,
            type: ['HYD', 'GEO', 'MET', 'SIS'][Math.floor(Math.random() * 4)],
            raw: `0x${Math.random().toString(16).slice(2, 10).toUpperCase()}`,
            timestamp: new Date().toISOString()
        }));
        socketIO.emit('dashboard:telemetry', telemetry);

        socketIO.emit('dashboard:health', {
            latency: Math.floor(Math.random() * 20) + 10 + 'ms',
            activeSensors: 45 + Math.floor(Math.random() * 5)
        });

        if (criticalFloodData) checkThresholds(criticalFloodData, { riskScore: 0 });
        if (criticalLandslideData) checkThresholds({ riskScore: 0 }, criticalLandslideData);

    }, 3000);
};

const checkThresholds = (flood, landslide) => {
    if (!socketIO) return;
    if (flood.riskScore > 80) {
        const alert = {
            id: Date.now(),
            type: 'Flood Warning',
            severity: 'CRITICAL',
            title: 'Critical Flood Risk Detected',
            description: `Water levels critical at ${flood.location.lat}, ${flood.location.lon}. Risk: ${flood.riskScore.toFixed(1)}%`,
            location: `${flood.location.lat}, ${flood.location.lon}`,
            timestamp: new Date().toISOString()
        };
        socketIO.emit('alerts:new', alert);
        sendAlert(alert);
    }

    if (landslide.riskScore > 75) {
        const alert = {
            id: Date.now() + 1,
            type: 'Landslide Alert',
            severity: 'HIGH',
            title: 'High Landslide Potential',
            description: `Unstable terrain detected near ${landslide.city}. Risk: ${landslide.riskScore.toFixed(1)}%`,
            location: landslide.city,
            timestamp: new Date().toISOString()
        };
        socketIO.emit('alerts:new', alert);
        sendAlert(alert);
    }
};

export const toggleSimulationMode = (enabled) => {
    if (enabled !== undefined) {
        IS_SIMULATION_MODE = !!enabled;
    } else {
        IS_SIMULATION_MODE = !IS_SIMULATION_MODE;
    }
    console.log(`📡 Simulation Mode: ${IS_SIMULATION_MODE ? 'ENABLED' : 'DISABLED'}`);
    return IS_SIMULATION_MODE;
};

export const getSimulationMode = () => IS_SIMULATION_MODE;
