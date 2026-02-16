// Mock API for Trust Trends

import { NextResponse } from 'next/server';

export async function GET() {
    const trends = [];
    const now = new Date();

    for (let i = 0; i < 30; i++) {
        const date = new Date(now.getTime() - (29 - i) * 24 * 60 * 60 * 1000);
        trends.push({
            date: date.toISOString().split('T')[0],
            trust_score: 75 + Math.random() * 15 + Math.sin(i / 5) * 5,
            accuracy: 80 + Math.random() * 10 + Math.cos(i / 6) * 5,
            false_positive_rate: 0.1 + Math.random() * 0.1
        });
    }

    return NextResponse.json({
        success: true,
        data: trends,
        timestamp: new Date().toISOString()
    });
}
