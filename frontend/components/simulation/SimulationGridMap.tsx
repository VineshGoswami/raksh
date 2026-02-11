'use client';

import { useEffect, useRef, useState } from 'react';
import 'leaflet/dist/leaflet.css';

let L: any;
if (typeof window !== 'undefined') {
    L = require('leaflet');
}

interface SimulationGridMapProps {
    currentTime: number;
    isPlaying: boolean;
}

export function SimulationGridMap({ currentTime, isPlaying }: SimulationGridMapProps) {
    const mapRef = useRef<any>(null);
    const containerRef = useRef<HTMLDivElement>(null);
    const gridLayerRef = useRef<any>(null);
    const routeLayerRef = useRef<any>(null);

    // Tehri Garhwal Region Coordinates
    const center: [number, number] = [30.3753, 78.4809];

    useEffect(() => {
        if (!containerRef.current || mapRef.current || !L) return;

        const map = L.map(containerRef.current, {
            zoomControl: false,
            attributionControl: false,
        }).setView(center, 13);

        L.tileLayer('https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png', {
            maxZoom: 19,
        }).addTo(map);

        mapRef.current = map;

        return () => {
            if (mapRef.current) {
                mapRef.current.remove();
                mapRef.current = null;
            }
        };
    }, []);

    // Generate or Update Grid
    useEffect(() => {
        if (!mapRef.current || !L) return;

        if (gridLayerRef.current) {
            mapRef.current.removeLayer(gridLayerRef.current);
        }

        const gridFeatures = [];
        const gridSize = 10;
        const spacing = 0.008; // Denser coverage for 15x15
        const startLat = center[0] - (gridSize * spacing) / 2;
        const startLon = center[1] - (gridSize * spacing) / 2;

        for (let r = 0; r < gridSize; r++) {
            for (let c = 0; c < gridSize; c++) {
                const lat = startLat + r * spacing;
                const lon = startLon + c * spacing;
                const id = r * gridSize + c;

                // Dynamic Color Logic based on time/id
                let color = '#10b981'; // Green (None)
                let opacity = 0.3;
                let label = `0${id}`;

                // Simulation Pattern
                const stage = (currentTime + id) % 24;
                if (stage > 20) {
                    color = '#ef4444'; // Red (Emergency)
                    opacity = 0.7;
                } else if (stage > 16) {
                    color = '#3b82f6'; // Deep Blue (High Water)
                    opacity = 0.8;
                } else if (stage > 12) {
                    color = '#f59e0b'; // Orange (Warning)
                    opacity = 0.5;
                } else if (stage > 8) {
                    color = '#eab308'; // Yellow (Watch)
                    opacity = 0.4;
                }

                // Force a specific "river" or "valley" path
                const isValley = (r === c) || (r === c + 1) || (r === c - 1);
                if (isValley && currentTime > 20) {
                    color = '#0ea5e9'; // Blue
                    opacity = Math.min(0.9, 0.4 + (currentTime / 100));
                }

                gridFeatures.push({
                    type: 'Feature',
                    properties: { id: `0${id}`, color, opacity, label },
                    geometry: {
                        type: 'Polygon',
                        coordinates: [[
                            [lon, lat],
                            [lon + spacing, lat],
                            [lon + spacing, lat + spacing],
                            [lon, lat + spacing],
                            [lon, lat]
                        ]]
                    }
                });
            }
        }

        const geoJsonData: any = { type: 'FeatureCollection', features: gridFeatures };

        gridLayerRef.current = L.geoJSON(geoJsonData, {
            style: (feature: any) => ({
                fillColor: feature.properties.color,
                fillOpacity: feature.properties.opacity,
                color: '#ffffff',
                weight: 0.5,
                opacity: 0.2
            }),
            onEachFeature: (feature: any, layer: any) => {
                layer.bindTooltip(feature.properties.id, {
                    permanent: true,
                    direction: 'center',
                    className: 'grid-label'
                });
            }
        }).addTo(mapRef.current);

        // Add a mock evacuation route (Dashed cyan line)
        if (!routeLayerRef.current) {
            const routeCoords = [
                [30.36, 78.47], [30.37, 78.48], [30.385, 78.485], [30.39, 78.49]
            ];
            routeLayerRef.current = L.polyline(routeCoords, {
                color: '#22d3ee', // Cyan
                weight: 2,
                dashArray: '5, 10',
                opacity: 0.8
            }).addTo(mapRef.current);
        }

    }, [currentTime]);

    return (
        <>
            <style jsx global>{`
                .grid-label {
                    background: transparent !important;
                    border: none !important;
                    box-shadow: none !important;
                    color: rgba(255,255,255,0.4) !important;
                    font-family: monospace !important;
                    font-size: 8px !important;
                    font-weight: bold !important;
                    text-shadow: 1px 1px 2px black;
                }
                .leaflet-tooltip-pane { z-index: 650; }
            `}</style>
            <div ref={containerRef} className="w-full h-full grayscale-[0.5]" />
        </>
    );
}
