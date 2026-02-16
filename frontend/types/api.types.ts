// API Types for Advanced Modules
// TypeScript interfaces for all backend endpoints

export interface EnsemblePrediction {
    flood_probability: number;
    landslide_probability: number;
    confidence_score: number;
    ensemble_agreement: number;
    timestamp: string;
    location: {
        lat: number;
        lon: number;
        name: string;
    };
}

export interface PredictionTrend {
    timestamp: string;
    flood_probability: number;
    landslide_probability: number;
    confidence: number;
}

export interface ModelComparison {
    model_name: string;
    accuracy: number;
    roc_auc: number;
    f1_score: number;
}

export interface FeatureImportance {
    feature_name: string;
    importance: number;
    description: string;
}

export interface ExplainabilityData {
    shap_values: FeatureImportance[];
    baseline_comparison: ModelComparison[];
}

// River Morphology Types
export interface RiverBoundary {
    type: 'Feature';
    geometry: {
        type: 'LineString' | 'Polygon';
        coordinates: number[][][] | number[][];
    };
    properties: {
        date: string;
        boundary_type: 'current' | 'historical' | 'predicted';
        confidence?: number;
    };
}

export interface ErosionZone {
    type: 'Feature';
    geometry: {
        type: 'Polygon';
        coordinates: number[][][];
    };
    properties: {
        risk_level: 'low' | 'moderate' | 'high' | 'critical';
        erosion_rate_m_per_year: number;
        area_sqm: number;
    };
}

export interface AffectedVillage {
    village_id: number;
    village_name: string;
    risk_score: number;
    risk_category: 'LOW' | 'MODERATE' | 'HIGH' | 'CRITICAL';
    distance_to_erosion_m: number;
    affected_population: number;
    location: {
        lat: number;
        lon: number;
    };
}

export interface MorphologyData {
    river_name: string;
    current_boundary: RiverBoundary;
    historical_boundaries: RiverBoundary[];
    predicted_drift_zone: ErosionZone[];
    erosion_risk_score: number;
    affected_villages: AffectedVillage[];
    prediction_confidence: number;
    forecast_months: number;
}

// Trust Index Types
export interface TrustScore {
    alert_id: number;
    trust_score: number;
    reliability_band: 'HIGH' | 'MEDIUM' | 'LOW' | 'VERY_LOW';
    alert_classification: string;
    components: {
        historical_accuracy: number;
        false_positive_rate: number;
        model_confidence: number;
        ensemble_agreement: number;
        public_response_rate: number;
    };
    recommendation: string;
    historical_context: {
        lookback_period_days: number;
        total_alerts_issued: number;
        correct_predictions: number;
        false_alarms: number;
        accuracy_percent: number;
    };
}

export interface TrustTrend {
    date: string;
    trust_score: number;
    accuracy: number;
    false_positive_rate: number;
}

// System Health Types
export interface ServiceStatus {
    name: string;
    status: 'healthy' | 'degraded' | 'down';
    latency_ms: number;
    last_check: string;
}

export interface SystemHealth {
    overall_status: 'healthy' | 'degraded' | 'critical';
    api_latency_ms: number;
    active_services: ServiceStatus[];
    data_freshness: {
        predictions: string;
        satellite_imagery: string;
        weather_data: string;
    };
    model_drift_status: {
        status: 'normal' | 'warning' | 'critical';
        drift_score: number;
        last_retrained: string;
    };
    uptime_percent: number;
}

// API Response wrappers
export interface ApiResponse<T> {
    success: boolean;
    data: T;
    error?: string;
    timestamp: string;
}

export interface PaginatedResponse<T> {
    data: T[];
    total: number;
    page: number;
    page_size: number;
}
