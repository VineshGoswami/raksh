// Mock API for Current River Morphology

import { NextResponse } from 'next/server';

export async function GET(request: Request) {
    const { searchParams } = new URL(request.url);
    const riverName = searchParams.get('river_name') || 'Ganges';

    const mockData = {
        success: true,
        data: {
            river_name: riverName,
            forecast_months: 12,
            erosion_risk_score: 67.8,
            prediction_confidence: 0.85,
            current_boundary: {
                type: 'Feature',
                properties: { date: '2024-02-12' },
                geometry: {
                    type: 'LineString',
                    coordinates: [
                        [78.42, 30.38],
                        [78.43, 30.39],
                        [78.44, 30.40],
                        [78.45, 30.41],
                        [78.46, 30.42]
                    ]
                }
            },
            historical_boundaries: [
                {
                    type: 'Feature',
                    properties: { date: '2023-02-12' },
                    geometry: {
                        type: 'LineString',
                        coordinates: [
                            [78.42, 30.37],
                            [78.43, 30.38],
                            [78.44, 30.39],
                            [78.45, 30.40],
                            [78.46, 30.41]
                        ]
                    }
                }
            ],
            predicted_drift_zone: [
                {
                    type: 'Feature',
                    properties: { risk_level: 'high', erosion_rate: 2.5 },
                    geometry: {
                        type: 'Polygon',
                        coordinates: [[
                            [78.43, 30.39],
                            [78.44, 30.39],
                            [78.44, 30.40],
                            [78.43, 30.40],
                            [78.43, 30.39]
                        ]]
                    }
                },
                {
                    type: 'Feature',
                    properties: { risk_level: 'moderate', erosion_rate: 1.2 },
                    geometry: {
                        type: 'Polygon',
                        coordinates: [[
                            [78.44, 30.40],
                            [78.45, 30.40],
                            [78.45, 30.41],
                            [78.44, 30.41],
                            [78.44, 30.40]
                        ]]
                    }
                }
            ],
            affected_villages: [
                {
                    village_id: 'V001',
                    village_name: 'Tehri Village',
                    location: { lat: 30.39, lon: 78.43 },
                    risk_score: 78.5,
                    risk_category: 'HIGH',
                    distance_to_erosion_m: 250,
                    affected_population: 1200,
                    infrastructure_value: 50000000
                },
                {
                    village_id: 'V002',
                    village_name: 'Ganesh Nagar',
                    location: { lat: 30.40, lon: 78.44 },
                    risk_score: 65.2,
                    risk_category: 'MODERATE',
                    distance_to_erosion_m: 450,
                    affected_population: 850,
                    infrastructure_value: 35000000
                },
                {
                    village_id: 'V003',
                    village_name: 'Riverside Colony',
                    location: { lat: 30.41, lon: 78.45 },
                    risk_score: 52.8,
                    risk_category: 'MODERATE',
                    distance_to_erosion_m: 680,
                    affected_population: 620,
                    infrastructure_value: 28000000
                }
            ]
        },
        timestamp: new Date().toISOString()
    };

    return NextResponse.json(mockData);
}
