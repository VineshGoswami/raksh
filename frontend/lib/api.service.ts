// API Service for Advanced Modules
// Centralized API client with error handling

import axios, { AxiosInstance, AxiosError } from 'axios';
import type {
    ApiResponse,
    EnsemblePrediction,
    PredictionTrend,
    ExplainabilityData,
    MorphologyData,
    TrustScore,
    TrustTrend,
    SystemHealth
} from '../types/api.types';

class ApiService {
    private client: AxiosInstance;

    constructor() {
        this.client = axios.create({
            baseURL: '', // Use relative paths for Next.js API routes
            timeout: 10000,
            headers: {
                'Content-Type': 'application/json',
            },
        });

        // Request interceptor
        this.client.interceptors.request.use(
            (config) => {
                // Add auth token if available
                const token = localStorage.getItem('auth_token');
                if (token) {
                    config.headers.Authorization = `Bearer ${token}`;
                }
                return config;
            },
            (error) => Promise.reject(error)
        );

        // Response interceptor
        this.client.interceptors.response.use(
            (response) => response,
            (error: AxiosError) => {
                console.error('API Error:', error.response?.data || error.message);
                return Promise.reject(error);
            }
        );
    }

    // Ensemble Predictions
    async getLatestPrediction(): Promise<EnsemblePrediction> {
        const response = await this.client.get<ApiResponse<EnsemblePrediction>>(
            '/api/predictions/latest'
        );
        return response.data.data;
    }

    async getPredictionTrends(hours: number = 72): Promise<PredictionTrend[]> {
        const response = await this.client.get<ApiResponse<PredictionTrend[]>>(
            '/api/predictions/trends',
            { params: { hours } }
        );
        return response.data.data;
    }

    async getExplainability(): Promise<ExplainabilityData> {
        const response = await this.client.get<ApiResponse<ExplainabilityData>>(
            '/api/predictions/explainability'
        );
        return response.data.data;
    }

    // River Morphology
    async getCurrentMorphology(riverName: string): Promise<MorphologyData> {
        const response = await this.client.get<ApiResponse<MorphologyData>>(
            '/api/morphology/current',
            { params: { river_name: riverName } }
        );
        return response.data.data;
    }

    async getMorphologyPrediction(
        riverName: string,
        forecastMonths: number = 12
    ): Promise<MorphologyData> {
        const response = await this.client.get<ApiResponse<MorphologyData>>(
            '/api/morphology/prediction',
            { params: { river_name: riverName, forecast_months: forecastMonths } }
        );
        return response.data.data;
    }

    // Trust Index
    async getLatestTrustScore(): Promise<TrustScore> {
        const response = await this.client.get<ApiResponse<TrustScore>>(
            '/api/trust/latest'
        );
        return response.data.data;
    }

    async getTrustTrends(days: number = 30): Promise<TrustTrend[]> {
        const response = await this.client.get<ApiResponse<TrustTrend[]>>(
            '/api/trust/trends',
            { params: { days } }
        );
        return response.data.data;
    }

    // System Health
    async getSystemHealth(): Promise<SystemHealth> {
        const response = await this.client.get<ApiResponse<SystemHealth>>(
            '/api/system/health'
        );
        return response.data.data;
    }
}

export const apiService = new ApiService();
export default apiService;
