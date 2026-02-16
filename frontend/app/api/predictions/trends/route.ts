// Mock API for Prediction Trends

import { NextResponse } from 'next/server';

export async function GET() {
    const now = new Date();
    const trends = [];

    for (let i = 0; i < 24; i++) {
        const timestamp = new Date(now.getTime() - (23 - i) * 3 * 60 * 60 * 1000);
        trends.push({
            timestamp: timestamp.toISOString(),
            flood_probability: 60 + Math.random() * 20 + Math.sin(i / 3) * 10,
            landslide_probability: 40 + Math.random() * 15 + Math.cos(i / 4) * 8,
            confidence: 80 + Math.random() * 15
        });
    }

    return NextResponse.json({
        success: true,
        data: trends,
        timestamp: new Date().toISOString()
    });
}
