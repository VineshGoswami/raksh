import { type ClassValue, clsx } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
    return twMerge(clsx(inputs));
}

export function formatNumber(num: number, decimals: number = 0): string {
    return new Intl.NumberFormat('en-US', {
        minimumFractionDigits: decimals,
        maximumFractionDigits: decimals,
    }).format(num);
}

export function formatPercentage(value: number, decimals: number = 0): string {
    return `${formatNumber(value, decimals)}%`;
}

export function formatDistance(meters: number): string {
    if (meters < 1000) {
        return `${formatNumber(meters, 0)}m`;
    }
    return `${formatNumber(meters / 1000, 2)}km`;
}

export function getAlertColor(level: string): string {
    switch (level.toUpperCase()) {
        case 'CRITICAL':
            return 'red';
        case 'WARNING':
            return 'orange';
        case 'INFO':
            return 'cyan';
        default:
            return 'blue';
    }
}

export function getRiskColor(percentage: number): string {
    if (percentage >= 80) return 'red';
    if (percentage >= 60) return 'orange';
    if (percentage >= 40) return 'cyan';
    return 'green';
}
