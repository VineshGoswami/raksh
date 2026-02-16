// Mock API for River Morphology Prediction

import { NextResponse } from 'next/server';

export async function GET(request: Request) {
    const { searchParams } = new URL(request.url);
    const riverName = searchParams.get('river_name') || 'Ganges';
    const forecastMonths = parseInt(searchParams.get('forecast_months') || '12');

    const mockData = {
        success: true,
        data: {
            river_name: riverName,
            forecast_months: forecastMonths,
            erosion_risk_score: 72.3,
            prediction_confidence: 0.82,
            predicted_drift_zone: [
                {
                    type: 'Feature',
                    properties: { risk_level: 'critical', erosion_rate: 3.8 },
                    geometry: {
                        type: 'Polygon',
                        coordinates: [[
                            [78.43, 30.385],
                            [78.44, 30.385],
                            [78.44, 30.395],
                            [78.43, 30.395],
                            [78.43, 30.385]
                        ]]
                    }
                }
            ],
            affected_villages: [
                {
                    village_id: 'V001',
                    village_name: 'Tehri Village',
                    location: { lat: 30.39, lon: 78.43 },
                    risk_score: 85.2,
                    risk_category: 'CRITICAL',
                    distance_to_erosion_m: 180,
                    affected_population: 1200,
                    infrastructure_value: 50000000
                }
            ]
        },
        timestamp: new Date().toISOString()
    };

    return NextResponse.json(mockData);
}
