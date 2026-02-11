// API Response Types
export interface ApiResponse<T> {
    data?: T;
    error?: string;
    timestamp: string;
}

export interface SystemHealthResponse {
    status: 'active' | 'degraded' | 'offline';
    monitoring: string;
    latency: string;
    sensors: {
        active: number;
        total: number;
        online: boolean;
    };
    timestamp: string;
}

export interface FloodRiskResponse {
    index: number;
    level: 'HIGH' | 'MODERATE' | 'LOW';
    highRiskLocations: number;
    criticalLocations: number;
    timestamp: string;
}

export interface LandslideRiskResponse {
    index: number;
    level: 'HIGH' | 'MODERATE' | 'LOW';
    highRiskZones: number;
    veryHighRiskZones: number;
    timestamp: string;
}

export interface AlertResponse {
    id: string;
    type: string;
    severity: 'CRITICAL' | 'WARNING' | 'INFO';
    title: string;
    description: string;
    location: string;
    timestamp: string;
    timeAgo: string;
}

export interface AlertsResponse {
    alerts: AlertResponse[];
    summary: {
        critical: number;
        warning: number;
        info: number;
        total: number;
    };
    timestamp: string;
}

export interface ResourceResponse {
    type: string;
    name: string;
    total: number;
    deployed: number;
    available: number;
    utilization: string;
}

export interface ResourcesResponse {
    resources: ResourceResponse[];
    timestamp: string;
}

export interface RainfallTrendData {
    time: string;
    rainfall: string;
}

export interface RainfallTrendResponse {
    title: string;
    subtitle: string;
    data: RainfallTrendData[];
    timestamp: string;
}

export interface RainfallIntensityResponse {
    current: string;
    max: string;
    status: string;
    anomaly: boolean;
    trend: Array<{ time: string; value: string }>;
    sensors?: Array<{ id: string; location: string; value: string; status: string; battery: string }>; // Added sensors
    stormCells?: Array<{ id: string; lat: number; lon: number; intensity: number; radius: number }>; // Added storm cells
    increase: string;
    timestamp: string;
}

export interface MapLayersResponse {
    flood: GeoJSON.FeatureCollection;
    landslide: GeoJSON.FeatureCollection;
}

export interface HighRiskLocationsResponse {
    count: number;
    locations: string[];
    timestamp: string;
}

export interface RiskPrediction {
    floodRisk: number;
    landslideRisk: number;
    overallRisk: number;
    confidence: number;
    factors: Array<{
        name: string;
        impact: number;
        description: string;
    }>;
    timestamp: string;
    explanation?: string;
}

export interface VulnerabilityRanking {
    location: string;
    vulnerabilityScore: number;
    population: number;
    riskFactors: string[];
    priority: 'HIGH' | 'MEDIUM' | 'LOW';
}

export interface VulnerabilityRankingsResponse {
    rankings: any[];
    lastUpdated: string;
}

export interface EvacuationRouteRequest {
    userLocation: [number, number];
}

export interface EvacuationRouteResponse {
    safeZones: any[];
    route: [number, number][]; // Array of [lat, lon]
    distance: number;
    estimatedTime: number;
    destination: string;
    googleMapsLink?: string;
    timestamp: string;
}

export interface Region {
    region_code: string;
    region_name: string;
    config_data: any;
}

export interface RegionsResponse {
    regions: Region[];
    timestamp: string;
}

export interface RegionResponse {
    region: Region;
    timestamp: string;
}
