/**
 * Hazard UI Logic System
 * Rules:
 * - Flood depth < 0.2m -> Green circle
 * - 0.2-0.5m -> Yellow triangle
 * - 0.5-1m -> Orange warning
 * - >1m -> Red flashing alert
 * - Landslide > 70% -> Slope crack overlay
 * - Confidence < 50% -> Dashed border
 */

export interface HazardMetrics {
    floodDepth: number; // in meters
    landslideProb: number; // 0-100
    confidence: number; // 0-100
}

export interface SymbolConfig {
    type: 'circle' | 'triangle' | 'warning' | 'alert';
    color: string;
    flashing: boolean;
    hasOverlay: boolean;
    borderStyle: 'solid' | 'dashed';
    label: string;
}

export function getHazardSymbolConfig(metrics: HazardMetrics): SymbolConfig {
    const { floodDepth, landslideProb, confidence } = metrics;

    let config: SymbolConfig = {
        type: 'circle',
        color: 'bg-green-500',
        flashing: false,
        hasOverlay: landslideProb > 70,
        borderStyle: confidence < 50 ? 'dashed' : 'solid',
        label: 'Normal'
    };

    // Flood Depth Rules
    if (floodDepth >= 1.0) {
        config.type = 'alert';
        config.color = 'bg-red-500';
        config.flashing = true;
        config.label = 'CRITICAL FLOOD';
    } else if (floodDepth >= 0.5) {
        config.type = 'warning';
        config.color = 'bg-orange-500';
        config.label = 'HIGH RISK';
    } else if (floodDepth >= 0.2) {
        config.type = 'triangle';
        config.color = 'bg-yellow-500';
        config.label = 'ELEVATED';
    } else {
        config.type = 'circle';
        config.color = 'bg-green-500';
        config.label = 'STABLE';
    }

    return config;
}
