'use client';

import { useEffect, useState, useRef } from 'react';
import 'leaflet/dist/leaflet.css';
import { MapLayersResponse } from '@/types/api';

// Only import leaflet on the client side
let L: any;
if (typeof window !== 'undefined') {
    L = require('leaflet');
}

interface InteractiveMapProps {
    layers?: MapLayersResponse;
    center?: [number, number];
    zoom?: number;
    onLocationSelect?: (location: [number, number]) => void;
    evacuationRoute?: Array<[number, number]>;
    showFloodLayer?: boolean;
    showLandslideLayer?: boolean;
    showFloodGrid?: boolean;
    simulationData?: any[]; // Array of {id, water_level}
}

export function InteractiveMap({
    layers,
    center = [30.0064, 78.3304], // Coordinates matching loaded DEM data
    zoom = 10,
    onLocationSelect,
    evacuationRoute,
    showFloodLayer = true,
    showLandslideLayer = true,
    showFloodGrid = false,
    simulationData = []
}: InteractiveMapProps) {
    const mapRef = useRef<any>(null);
    const containerRef = useRef<HTMLDivElement>(null);
    const floodLayerRef = useRef<any>(null);
    const landslideLayerRef = useRef<any>(null);
    const routeLayerRef = useRef<any>(null);
    const floodGridLayerRef = useRef<any>(null);

    // Simulation State
    const [simUpdates, setSimUpdates] = useState<Map<number, number>>(new Map());

    // Expose update function to parent (if needed) or use props if state is lifted
    // For now, let's assume parent creates the control and passes updates? 
    // Actually, let's modify props to accept updates or expose a ref.
    // Better: Lift state to MapPage or use a Context?
    // Quickest for prototype: Add `simulationData` prop.


    // Fetch Flood Grid Data
    const updateFloodGrid = async () => {
        if (!mapRef.current || !showFloodGrid || !L) return;

        const bounds = mapRef.current.getBounds();
        const bbox = `${bounds.getWest()},${bounds.getSouth()},${bounds.getEast()},${bounds.getNorth()}`;

        try {
            // Fetch grid cells from API
            // Note: In a real app we would use SWR or React Query and debounce this
            const response = await fetch(`http://localhost:8000/grid/cells?bounds=${bbox}`);
            const data = await response.json();

            if (floodGridLayerRef.current) {
                mapRef.current.removeLayer(floodGridLayerRef.current);
            }

            if (data && data.features) {
                const gridLayer = L.geoJSON(data, {
                    style: (feature: any) => {
                        const props = feature.properties;
                        const isRiver = props.is_river;
                        let waterLevel = 0;

                        // Check simulation data
                        // This search is O(N) inside loop! We need a map.
                        // Optimization: Create map once in useEffect.
                        // For now, let's rely on the parent passing a Map or object.
                        // If simulationData is array, we might have performance hit.
                        // Let's assume we update the feature properties directly or use a lookup.

                        // Use the lookup map created in useEffect
                        if (simUpdates.has(props.id)) {
                            waterLevel = simUpdates.get(props.id) || 0;
                        }

                        // Style Logic
                        if (isRiver) {
                            return {
                                color: 'transparent',
                                fillColor: '#3b82f6', // Bright Blue for Rivers
                                fillOpacity: 0.8,
                                weight: 0
                            };
                        }

                        // Simulation Water
                        if (waterLevel > 0.05) { // Show if > 5cm
                            const opacity = Math.min(0.9, 0.3 + (waterLevel / 2.0)); // Cap at 2m
                            return {
                                color: 'transparent',
                                fillColor: '#0ea5e9', // Sky Blue
                                fillOpacity: opacity,
                                weight: 0
                            };
                        }

                        const runoff = props.runoff_coeff || 0;
                        // For non-river cells, show Runoff Potential (Flood Risk)
                        // Higher runoff = darker blue/cyan
                        if (runoff > 0.5) {
                            return {
                                color: 'transparent',
                                fillColor: '#06b6d4', // Cyan
                                fillOpacity: runoff * 0.4, // Reduced opacity to verify sim overlay
                                weight: 0
                            };
                        }

                        // Default low risk cells - show very faintly to indicate grid presence
                        return {
                            color: '#ffffff',
                            weight: 0.5,
                            opacity: 0.1,
                            fillColor: 'transparent',
                            fillOpacity: 0
                        };
                    },
                    onEachFeature: (feature: any, layer: any) => {
                        const p = feature.properties;
                        layer.bindPopup(`
                            <div class="p-2 gap-1 flex flex-col min-w-[150px]">
                                <h4 class="font-bold text-xs uppercase tracking-wider text-slate-400">Grid Cell ${p.id}</h4>
                                <div class="grid grid-cols-2 gap-x-4 gap-y-1 text-xs">
                                    <span class="text-slate-500">Elevation:</span>
                                    <span class="font-mono text-right">${p.elevation?.toFixed(1)}m</span>
                                    
                                    <span class="text-slate-500">Slope:</span>
                                    <span class="font-mono text-right">${p.slope?.toFixed(1)}°</span>
                                    
                                    <span class="text-slate-500">Runoff:</span>
                                    <span class="font-mono text-right text-blue-400">${(p.runoff_coeff * 100).toFixed(0)}%</span>
                                    
                                    <span class="text-slate-500">River Dist:</span>
                                    <span class="font-mono text-right">${p.distance_to_river?.toFixed(0)}m</span>
                                </div>
                                ${p.is_river ? '<div class="mt-1 text-[10px] bg-blue-500/20 text-blue-300 px-2 py-0.5 rounded text-center font-bold">RIVER ZONE</div>' : ''}
                            </div>
                        `);
                    }
                }).addTo(mapRef.current);
                floodGridLayerRef.current = gridLayer;
            }
        } catch (e) {
            console.error("Failed to load flood grid", e);
        }
    };


    // Initialize map
    useEffect(() => {
        if (!containerRef.current || mapRef.current || !L) return;

        const map = L.map(containerRef.current).setView(center, zoom);

        // Fix Leaflet's default icon path issues
        delete (L.Icon.Default.prototype as any)._getIconUrl;
        L.Icon.Default.mergeOptions({
            iconRetinaUrl: '/leaflet/marker-icon-2x.png',
            iconUrl: '/leaflet/marker-icon.png',
            shadowUrl: '/leaflet/marker-shadow.png',
        });

        // Add tile layer
        // Switched to Voyager for "normal" colored map as requested
        L.tileLayer('https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png', {
            attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors &copy; <a href="https://carto.com/attributions">CARTO</a>',
            maxZoom: 19,
        }).addTo(map);

        // Handle map clicks
        if (onLocationSelect) {
            map.on('click', (e: any) => {
                onLocationSelect([e.latlng.lat, e.latlng.lng]);
            });
        }

        mapRef.current = map;

        return () => {
            map.remove();
            mapRef.current = null;
        };
    }, []);

    // Update flood layer
    useEffect(() => {
        if (!mapRef.current || !layers?.flood || !L) return;

        // Remove existing layer
        if (floodLayerRef.current) {
            mapRef.current.removeLayer(floodLayerRef.current);
        }

        if (showFloodLayer) {
            const floodLayer = L.geoJSON(layers.flood, {
                pointToLayer: (feature: any, latlng: any) => {
                    const riskLevel = feature?.properties?.risk_level;
                    let color = '#818cf8';

                    if (riskLevel === 'CRITICAL') color = '#f43f5e';
                    else if (riskLevel === 'HIGH') color = '#fbbf24';
                    else if (riskLevel === 'MODERATE') color = '#a78bfa';
                    else if (riskLevel === 'LOW') color = '#34d399';

                    return L.circleMarker(latlng, {
                        radius: 8,
                        fillColor: color,
                        color: '#fff',
                        weight: 1,
                        opacity: 1,
                        fillOpacity: 0.8
                    });
                },
                style: (feature: any) => {
                    const riskLevel = feature?.properties?.risk_level;
                    let color = '#818cf8';

                    if (riskLevel === 'CRITICAL') color = '#f43f5e';
                    else if (riskLevel === 'HIGH') color = '#fbbf24';
                    else if (riskLevel === 'MODERATE') color = '#a78bfa';
                    else if (riskLevel === 'LOW') color = '#34d399';

                    return {
                        color,
                        weight: 2,
                        opacity: 0.7,
                        fillOpacity: 0.3,
                    };
                },
                onEachFeature: (feature: any, layer: any) => {
                    if (feature.properties) {
                        layer.bindPopup(`
                            <div class="p-2 dark-popup">
                                <h3 class="font-bold text-sm mb-1">Flood Risk Zone</h3>
                                <p class="text-xs"><strong>Risk Level:</strong> ${feature.properties.risk_level}</p>
                                <p class="text-xs"><strong>Location:</strong> ${feature.properties.location}</p>
                            </div>
                        `);
                    }
                },
            }).addTo(mapRef.current);

            floodLayerRef.current = floodLayer;
        }
    }, [layers?.flood, showFloodLayer]);

    // Update landslide layer
    useEffect(() => {
        if (!mapRef.current || !layers?.landslide || !L) return;

        // Remove existing layer
        if (landslideLayerRef.current) {
            mapRef.current.removeLayer(landslideLayerRef.current);
        }

        if (showLandslideLayer) {
            const landslideLayer = L.geoJSON(layers.landslide, {
                pointToLayer: (feature: any, latlng: any) => {
                    const riskLevel = feature?.properties?.risk_level;
                    let color = '#a855f7';

                    if (riskLevel === 'VERY HIGH') color = '#f43f5e';
                    else if (riskLevel === 'HIGH') color = '#fbbf24';
                    else if (riskLevel === 'MODERATE') color = '#a78bfa';
                    else if (riskLevel === 'LOW') color = '#34d399';

                    return L.circleMarker(latlng, {
                        radius: 8,
                        fillColor: color,
                        color: '#fff',
                        weight: 1,
                        opacity: 1,
                        fillOpacity: 0.8
                    });
                },
                style: (feature: any) => {
                    const riskLevel = feature?.properties?.risk_level;
                    let color = '#a855f7'; // Purple

                    if (riskLevel === 'VERY HIGH') color = '#f43f5e';
                    else if (riskLevel === 'HIGH') color = '#fbbf24';
                    else if (riskLevel === 'MODERATE') color = '#a78bfa';
                    else if (riskLevel === 'LOW') color = '#34d399';

                    return {
                        color,
                        weight: 2,
                        opacity: 0.7,
                        fillOpacity: 0.3,
                    };
                },
                onEachFeature: (feature: any, layer: any) => {
                    if (feature.properties) {
                        layer.bindPopup(`
                            <div class="p-2 dark-popup">
                                <h3 class="font-bold text-sm mb-1">Landslide Risk Zone</h3>
                                <p class="text-xs"><strong>Risk Level:</strong> ${feature.properties.risk_level}</p>
                                <p class="text-xs"><strong>Location:</strong> ${feature.properties.location}</p>
                            </div>
                        `);
                    }
                },
            }).addTo(mapRef.current);

            landslideLayerRef.current = landslideLayer;
        }
    }, [layers?.landslide, showLandslideLayer]);

    // Route Markers Ref
    const routeMarkersRef = useRef<any[]>([]);

    // Update evacuation route
    useEffect(() => {
        if (!mapRef.current || !L) return;

        // Cleanup previous route and markers
        if (routeLayerRef.current) {
            mapRef.current.removeLayer(routeLayerRef.current);
        }
        routeMarkersRef.current.forEach(marker => mapRef.current.removeLayer(marker));
        routeMarkersRef.current = [];

        if (evacuationRoute && evacuationRoute.length > 0) {
            // solid blue line (Google Maps style)
            const route = L.polyline(evacuationRoute, {
                color: '#4285F4', // Google Blue
                weight: 6,
                opacity: 0.9,
                lineJoin: 'round',
                lineCap: 'round'
            }).addTo(mapRef.current);

            routeLayerRef.current = route;

            // Add Start/End Markers
            const startPoint = evacuationRoute[0];
            const endPoint = evacuationRoute[evacuationRoute.length - 1];

            const startMarker = L.circleMarker(startPoint, {
                radius: 6,
                fillColor: '#ffffff',
                color: '#4285F4',
                weight: 3,
                opacity: 1,
                fillOpacity: 1
            }).addTo(mapRef.current);

            const endMarker = L.circleMarker(endPoint, {
                radius: 6,
                fillColor: '#ef4444', // Red
                color: '#ffffff',
                weight: 2,
                opacity: 1,
                fillOpacity: 1
            }).addTo(mapRef.current);

            routeMarkersRef.current.push(startMarker, endMarker);

            // Fit map to route bounds
            mapRef.current.fitBounds(route.getBounds(), { padding: [100, 100] });
        }
    }, [evacuationRoute]);

    // Update Flood Grid on Move
    useEffect(() => {
        if (!mapRef.current) return;

        const onMoveEnd = () => {
            if (showFloodGrid) {
                updateFloodGrid();
            }
        };

        mapRef.current.on('moveend', onMoveEnd);

        // Initial load
        if (showFloodGrid) {
            updateFloodGrid();
        }

        return () => {
            if (mapRef.current) {
                mapRef.current.off('moveend', onMoveEnd);
            }
        };
    }, [showFloodGrid]);

    // Process Simulation Updates
    useEffect(() => {
        if (!simulationData || simulationData.length === 0) {
            if (simUpdates.size > 0) setSimUpdates(new Map());
            return;
        }

        const newMap = new Map(simUpdates);
        let changed = false;
        simulationData.forEach(update => {
            newMap.set(update.id, update.water_level);
            changed = true;
        });

        if (changed) {
            setSimUpdates(newMap);
            // Force re-render of style
            if (floodGridLayerRef.current) {
                floodGridLayerRef.current.setStyle((feature: any) => {
                    // Re-run the style function logic
                    // We need to copy the style function from above or refactor it.
                    // IMPORTANT: Leaflet doesn't auto-update style if just state changes, 
                    // unless we call setStyle.

                    // Quick duplication of style logic for the setter (cleaner to extract function but inline for now is robust)
                    const props = feature.properties;
                    const isRiver = props.is_river;
                    let waterLevel = 0;
                    if (newMap.has(props.id)) {
                        waterLevel = newMap.get(props.id) || 0;
                    }

                    if (isRiver) {
                        return { color: 'transparent', fillColor: '#3b82f6', fillOpacity: 0.8, weight: 0 };
                    }
                    // Simulation Water
                    if (waterLevel > 0.01) { // Show if > 1cm (was 5cm)
                        const opacity = Math.min(0.9, 0.4 + (waterLevel / 2.0)); // Start more opaque
                        return {
                            color: 'transparent',
                            fillColor: '#0ea5e9', // Sky Blue
                            fillOpacity: opacity,
                            weight: 0,
                            className: 'transition-all duration-500 ease-in-out' // Smooth color transition
                        };
                    }
                    const runoff = props.runoff_coeff || 0;
                    if (runoff > 0.5) {
                        return { color: 'transparent', fillColor: '#06b6d4', fillOpacity: runoff * 0.4, weight: 0 };
                    }
                    return { color: '#ffffff', weight: 0.5, opacity: 0.1, fillColor: 'transparent', fillOpacity: 0 };
                });
            }
        }
    }, [simulationData]);

    return (
        <div
            ref={containerRef}
            className="w-full h-full rounded-lg overflow-hidden"
            style={{ minHeight: '500px' }}
        />
    );
}
