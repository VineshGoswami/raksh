'use client';

import { useEffect, useRef } from 'react';
import 'leaflet/dist/leaflet.css';

// Only import leaflet on the client side
let L: any;
if (typeof window !== 'undefined') {
    L = require('leaflet');
}

interface StormCell {
    id: string;
    lat: number;
    lon: number;
    intensity: number;
    radius: number;
}

interface RadarMapProps {
    stormCells: StormCell[];
    center?: [number, number];
    zoom?: number;
    isRadarActive: boolean;
}

export default function RadarMap({
    stormCells,
    center = [30.37, 78.48], // Tehri Garhwal
    zoom = 10,
    isRadarActive
}: RadarMapProps) {
    const mapRef = useRef<any>(null);
    const containerRef = useRef<HTMLDivElement>(null);
    const stormLayerRef = useRef<any>(null);

    // Initialize map
    useEffect(() => {
        if (!containerRef.current || mapRef.current || !L) return;

        const map = L.map(containerRef.current, {
            zoomControl: false,
            attributionControl: false
        }).setView(center, zoom);

        // Radar Style - Dark Matter
        L.tileLayer('https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png', {
            maxZoom: 19,
        }).addTo(map);

        mapRef.current = map;

        return () => {
            map.remove();
            mapRef.current = null;
        };
    }, []);

    // Update markers when stormCells or isRadarActive changes
    useEffect(() => {
        if (!mapRef.current || !L) return;

        // Cleanup previous layer
        if (stormLayerRef.current) {
            mapRef.current.removeLayer(stormLayerRef.current);
        }

        if (!isRadarActive) return;

        const stormLayer = L.layerGroup();

        stormCells.forEach(cell => {
            // Draw glowing blob
            const color = cell.intensity > 80 ? '#f43f5e' : cell.intensity > 40 ? '#fbbf24' : '#06b6d4';

            // Outer glow (circle marker with no stroke)
            L.circle([cell.lat, cell.lon], {
                radius: cell.radius * 100000,
                fillColor: color,
                fillOpacity: 0.2,
                color: 'transparent',
                interactive: false,
                className: 'radar-blob-glow'
            }).addTo(stormLayer);

            // Core
            L.circleMarker([cell.lat, cell.lon], {
                radius: 4,
                fillColor: '#fff',
                fillOpacity: 1,
                color: color,
                weight: 2,
                className: 'radar-pulse-marker'
            }).addTo(stormLayer);
        });

        stormLayer.addTo(mapRef.current);
        stormLayerRef.current = stormLayer;

    }, [stormCells, isRadarActive]);

    return (
        <div className="w-full h-full relative">
            <div
                ref={containerRef}
                className="w-full h-full"
                style={{ background: '#050510' }}
            />
            {/* CSS for custom animations */}
            <style jsx global>{`
                .radar-blob-glow {
                    filter: blur(15px);
                    animation: pulse-opac 3s infinite ease-in-out;
                }
                .radar-pulse-marker {
                    filter: drop-shadow(0 0 10px currentColor);
                }
                @keyframes pulse-opac {
                    0%, 100% { fill-opacity: 0.15; }
                    50% { fill-opacity: 0.35; }
                }
            `}</style>
        </div>
    );
}
