import { io } from '../server.js';
import { v4 as uuidv4 } from 'uuid';

// Simulation Configuration
const SIMULATION_INTERVAL = 3000; // 3 seconds
const ALERT_CHANCE = 0.2; // 20% chance of new alert per interval

// Simulated Data State
let rainfallIntensity = 0;
let trend = [];

// Helper to generate random location
const locations = [
    'Dichali Bichali', 'Lambgaon', 'Chamba', 'New Tehri',
    'Ghansali', 'Devprayag', 'Narendranagar', 'Pratapnagar'
];

const getRandomLocation = () => locations[Math.floor(Math.random() * locations.length)];

// Helper to generate random alert
const generateAlert = () => {
    const types = ['Flood Warning', 'Landslide Alert', 'Heavy Rainfall', 'River Level Rise'];
    const severities = ['INFO', 'WARNING', 'CRITICAL'];

    return {
        id: uuidv4(),
        type: types[Math.floor(Math.random() * types.length)],
        severity: severities[Math.floor(Math.random() * severities.length)],
        title: `${types[Math.floor(Math.random() * types.length)]} detected`,
        description: `An anomaly has been detected near ${getRandomLocation()}. Local teams specific to this zone are advised to be on standby.`,
        location: getRandomLocation(),
        timestamp: new Date().toISOString()
    };
};

export const startSimulation = () => {
    console.log('🔄 Real-time Data Simulation Started');

    setInterval(() => {
        // 1. Simulate Rainfall Intensity
        // Random walk logic: mostly stable, sometimes spikes
        const change = (Math.random() - 0.5) * 5;
        rainfallIntensity = Math.max(0, rainfallIntensity + change);

        // Ensure baseline
        if (rainfallIntensity < 5) rainfallIntensity = 5 + Math.random() * 5;
        if (rainfallIntensity > 100) rainfallIntensity = 100;

        // Emit Rainfall Update
        io.emit('dashboard:rainfall', {
            current: rainfallIntensity.toFixed(1),
            status: rainfallIntensity > 50 ? 'Heavy Rain' : rainfallIntensity > 30 ? 'Moderate Rain' : 'Light Rain',
            increase: `${(Math.random() * 10).toFixed(1)}mm/hr increase`,
            timestamp: new Date().toISOString()
        });

        // 2. Simulate System Health
        io.emit('dashboard:health', {
            latency: Math.floor(Math.random() * 20) + 'ms',
            activeSensors: Math.floor(Math.random() * 5) + 45, // 45-50 sensors
            timestamp: new Date().toISOString()
        });

        // 3. Simulate New Alert (occasional)
        if (Math.random() < ALERT_CHANCE) {
            const newAlert = generateAlert();
            io.emit('alerts:new', newAlert);
            console.log(`⚠️  New Alert Simulated: ${newAlert.title}`);
        }

        // 4. Simulate Resource Updates
        io.emit('resources:update', [
            { name: 'NDRF Teams', active: Math.floor(Math.random() * 5) + 10, total: 20 },
            { name: 'Medical Units', active: Math.floor(Math.random() * 8) + 12, total: 30 },
            { name: 'Rescue Boats', active: Math.floor(Math.random() * 3) + 7, total: 15 }
        ]);

    }, SIMULATION_INTERVAL);
};
