export interface Alert {
    id: string;
    level: 'CRITICAL' | 'WARNING' | 'INFO';
    title: string;
    description: string;
    location?: string;
    timestamp: string;
}

export interface SafeZone {
    id: number;
    name: string;
    type: string;
    latitude: number;
    longitude: number;
    capacity: number;
    occupancy: number;
    status: 'active' | 'inactive';
}

export interface RiskModel {
    name: string;
    type: 'flood' | 'landslide';
    probability: number;
    confidence: number;
    precision: number;
    status: 'CRITICAL' | 'HIGH PROBABILITY' | 'MONITOR' | 'STABLE';
    lastUpdate: string;
    description: string;
}

export interface ResourceDeployment {
    name: string;
    active: number;
    total: number;
    utilization: number;
}

export interface RainfallData {
    timestamp: string;
    intensity: number;
    accumulation: number;
}

export interface SystemStatus {
    status: 'ONLINE' | 'OFFLINE' | 'DEGRADED';
    latency: number;
    sensors: {
        active: number;
        total: number;
    };
    satellites: {
        online: number;
        total: number;
    };
}
