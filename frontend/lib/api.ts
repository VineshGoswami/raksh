import {
    SystemHealthResponse,
    FloodRiskResponse,
    LandslideRiskResponse,
    AlertsResponse,
    ResourcesResponse,
    RainfallTrendResponse,
    RainfallIntensityResponse,
    MapLayersResponse,
    HighRiskLocationsResponse,
    RiskPrediction,
    VulnerabilityRankingsResponse,
    EvacuationRouteRequest,
    EvacuationRouteResponse,
    RegionsResponse,
    RegionResponse,
} from '@/types/api';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000';

class ApiService {
    private baseUrl: string;

    constructor(baseUrl: string = API_BASE_URL) {
        this.baseUrl = baseUrl;
    }

    private async request<T>(endpoint: string, options?: RequestInit): Promise<T> {
        try {
            const response = await fetch(`${this.baseUrl}${endpoint}`, {
                ...options,
                headers: {
                    'Content-Type': 'application/json',
                    ...options?.headers,
                },
            });

            if (!response.ok) {
                throw new Error(`API Error: ${response.status} ${response.statusText}`);
            }

            return await response.json();
        } catch (error) {
            console.error(`API request failed for ${endpoint}:`, error);
            throw error;
        }
    }

    // Dashboard APIs
    async getSystemHealth(): Promise<SystemHealthResponse> {
        return this.request<SystemHealthResponse>('/api/dashboard/system-health');
    }

    async getFloodRisk(): Promise<FloodRiskResponse> {
        return this.request<FloodRiskResponse>('/api/dashboard/flood-risk');
    }

    async getLandslideRisk(): Promise<LandslideRiskResponse> {
        return this.request<LandslideRiskResponse>('/api/dashboard/landslide-risk');
    }

    async getAlerts(): Promise<AlertsResponse> {
        return this.request<AlertsResponse>('/api/dashboard/alerts');
    }

    async getResources(): Promise<ResourcesResponse> {
        return this.request<ResourcesResponse>('/api/dashboard/resources');
    }

    async getRainfallTrend(): Promise<RainfallTrendResponse> {
        return this.request<RainfallTrendResponse>('/api/dashboard/rainfall-trend');
    }

    async getRainfallIntensity(): Promise<RainfallIntensityResponse> {
        return this.request<RainfallIntensityResponse>('/api/dashboard/rainfall-intensity');
    }

    async getMapLayers(): Promise<MapLayersResponse> {
        return this.request<MapLayersResponse>('/api/dashboard/map-layers');
    }

    async getHighRiskLocations(): Promise<HighRiskLocationsResponse> {
        return this.request<HighRiskLocationsResponse>('/api/dashboard/high-risk-locations');
    }

    async getCurrentPrediction(region?: string): Promise<RiskPrediction> {
        const query = region ? `?region=${region}` : '';
        return this.request<RiskPrediction>(`/api/dashboard/predictions/current${query}`);
    }

    async getVulnerabilityRankings(region?: string): Promise<VulnerabilityRankingsResponse> {
        const query = region ? `?region=${region}` : '';
        return this.request<VulnerabilityRankingsResponse>(`/api/dashboard/vulnerability/rankings${query}`);
    }

    async getEvacuationRoute(userLocation: [number, number]): Promise<EvacuationRouteResponse> {
        return this.request<EvacuationRouteResponse>('/api/dashboard/routes/evacuation', {
            method: 'POST',
            body: JSON.stringify({ userLocation }),
        });
    }

    async searchVillages(query: string): Promise<any[]> {
        return this.request<any[]>(`/api/dashboard/villages?query=${encodeURIComponent(query)}`);
    }

    async generateReport(type: string, startDate?: string, endDate?: string): Promise<Blob> {
        const response = await fetch(`${this.baseUrl}/api/dashboard/generate-report`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ type, startDate, endDate }),
        });

        if (!response.ok) {
            throw new Error(`Report generation failed: ${response.statusText}`);
        }

        return await response.blob();
    }

    // Regions APIs
    async getRegions(): Promise<RegionsResponse> {
        return this.request<RegionsResponse>('/api/regions');
    }

    async getRegion(code: string): Promise<RegionResponse> {
        return this.request<RegionResponse>(`/api/regions/${code}`);
    }

    // AI Training APIs
    async startTraining(): Promise<any> {
        return this.request<any>('/api/dashboard/ai/train', { method: 'POST' });
    }

    async chat(message: string): Promise<any> {
        const response = await fetch('http://localhost:8000/chat', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ message, history: [] })
        });
        if (!response.ok) throw new Error('Chat failed');
        return response.json();
    }

    async getTrainingStatus(): Promise<any> {
        return this.request<any>('/api/dashboard/ai/status');
    }

    // Health check
    async healthCheck(): Promise<{ status: string; timestamp: string }> {
        return this.request<{ status: string; timestamp: string }>('/health');
    }
}

// Export singleton instance
export const api = new ApiService();

// Export class for testing or custom instances
export default ApiService;
