// Mock API Endpoints for Advanced Modules
// Temporary mock data until backend APIs are fully connected

import { NextResponse } from 'next/server';

// Mock Ensemble Prediction Data
export async function GET() {
    const mockData = {
        success: true,
        data: {
            flood_probability: 72.5,
            landslide_probability: 45.3,
            confidence_score: 88.2,
            ensemble_agreement: 92.1,
            timestamp: new Date().toISOString(),
            location: {
                lat: 30.4,
                lon: 78.4,
                name: 'Tehri Garhwal'
            }
        },
        timestamp: new Date().toISOString()
    };

    return NextResponse.json(mockData);
}
