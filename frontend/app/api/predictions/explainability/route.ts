// Mock API for Model Explainability

import { NextResponse } from 'next/server';

export async function GET() {
    const mockData = {
        success: true,
        data: {
            shap_values: [
                { feature_name: 'Rainfall (24h)', importance: 0.28, description: 'Recent precipitation' },
                { feature_name: 'Soil Moisture', importance: 0.22, description: 'Ground saturation' },
                { feature_name: 'River Discharge', importance: 0.18, description: 'Water flow rate' },
                { feature_name: 'Slope Angle', importance: 0.15, description: 'Terrain steepness' },
                { feature_name: 'Historical Events', importance: 0.10, description: 'Past occurrences' },
                { feature_name: 'Vegetation Cover', importance: 0.07, description: 'Land cover' }
            ],
            baseline_comparison: [
                { model_name: 'CWC Baseline', accuracy: 0.75, roc_auc: 0.78, f1_score: 0.73 },
                { model_name: 'XGBoost', accuracy: 0.84, roc_auc: 0.87, f1_score: 0.82 },
                { model_name: 'LSTM', accuracy: 0.86, roc_auc: 0.89, f1_score: 0.85 },
                { model_name: 'Ensemble', accuracy: 0.88, roc_auc: 0.92, f1_score: 0.86 }
            ]
        },
        timestamp: new Date().toISOString()
    };

    return NextResponse.json(mockData);
}
