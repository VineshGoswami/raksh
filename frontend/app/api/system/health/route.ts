// Mock API for System Health

import { NextResponse } from 'next/server';

export async function GET() {
    const mockData = {
        success: true,
        data: {
            overall_status: 'healthy',
            api_latency_ms: 45 + Math.random() * 20,
            active_services: [
                { name: 'Prediction Service', status: 'healthy', latency_ms: 32, last_check: new Date().toISOString() },
                { name: 'Database', status: 'healthy', latency_ms: 15, last_check: new Date().toISOString() },
                { name: 'River Morphology', status: 'healthy', latency_ms: 58, last_check: new Date().toISOString() },
                { name: 'Trust Index', status: 'healthy', latency_ms: 28, last_check: new Date().toISOString() },
                { name: 'Alert System', status: 'healthy', latency_ms: 42, last_check: new Date().toISOString() }
            ],
            data_freshness: {
                predictions: '2 minutes ago',
                satellite_imagery: '6 hours ago',
                weather_data: '15 minutes ago'
            },
            model_drift_status: {
                status: 'normal',
                drift_score: 0.12,
                last_retrained: '2024-02-01'
            },
            uptime_percent: 99.87
        },
        timestamp: new Date().toISOString()
    };

    return NextResponse.json(mockData);
}
