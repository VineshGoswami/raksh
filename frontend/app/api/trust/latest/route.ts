// Mock API for Trust Index

import { NextResponse } from 'next/server';

export async function GET() {
    const mockData = {
        success: true,
        data: {
            alert_id: 12345,
            trust_score: 82.5,
            reliability_band: 'HIGH',
            alert_classification: 'ADVISORY_ISSUED',
            components: {
                historical_accuracy: 0.85,
                false_positive_rate: 0.12,
                model_confidence: 0.88,
                ensemble_agreement: 0.92,
                public_response_rate: 0.75
            },
            recommendation: 'High reliability (score: 82.5) - Activate full emergency response and SDRF deployment',
            historical_context: {
                lookback_period_days: 365,
                total_alerts_issued: 45,
                correct_predictions: 38,
                false_alarms: 7,
                accuracy_percent: 84.4
            }
        },
        timestamp: new Date().toISOString()
    };

    return NextResponse.json(mockData);
}
