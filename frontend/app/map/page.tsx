'use client';

import { useState, useEffect } from 'react';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { Header } from '@/components/layout/Header';
import dynamic from 'next/dynamic';
import { EvacuationRoutePanel } from '@/components/map/EvacuationRoutePanel';
import { api } from '@/lib/api';

const InteractiveMap = dynamic(
    () => import('@/components/map/InteractiveMap').then((mod) => mod.InteractiveMap),
    { ssr: false }
);

import { LayerControl } from '@/components/map/LayerControl';
import { MapLayersResponse, EvacuationRouteResponse } from '@/types/api';
import { Loader2, AlertCircle } from 'lucide-react';
import { SimulationDashboard } from '@/components/simulation/SimulationDashboard';

export default function MapPage() {
    const [layers, setLayers] = useState<MapLayersResponse | undefined>(undefined);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    // Layer states
    const [showFlood, setShowFlood] = useState(true);
    const [showLandslide, setShowLandslide] = useState(true);
    const [showSeismic, setShowSeismic] = useState(false);
    const [showFloodGrid, setShowFloodGrid] = useState(false);

    // Routing states
    const [isRouting, setIsRouting] = useState(false);
    const [routeData, setRouteData] = useState<EvacuationRouteResponse | undefined>(undefined);

    // Simulation State
    const [simData, setSimData] = useState<any[]>([]);

    useEffect(() => {
        const fetchMapData = async () => {
            try {
                setIsLoading(true);
                const data = await api.getMapLayers();
                setLayers(data);
                setError(null);
            } catch (err) {
                console.error('Failed to fetch map layers:', err);
                setError('Failed to load map data. Please ensure the backend is running.');
            } finally {
                setIsLoading(false);
            }
        };

        fetchMapData();
    }, []);

    const handleCalculateRoute = async (location: string) => {
        try {
            setIsRouting(true);
            let userLocation: [number, number];

            // Check if input is "lat,lon" format
            if (location.includes(',')) {
                const [lat, lon] = location.split(',').map(Number);
                if (!isNaN(lat) && !isNaN(lon)) {
                    userLocation = [lat, lon];
                } else {
                    // Fallback
                    userLocation = [30.3753, 78.4809];
                }
            } else {
                // Fallback if just name is passed without coords (shouldn't happen with search selection)
                // But if user types manually, we might need geocoding. 
                // For now, default to Tehri center
                userLocation = [30.3753, 78.4809];
            }

            const response = await api.getEvacuationRoute(userLocation);
            setRouteData(response);
        } catch (err) {
            console.error('Routing failed:', err);
            setError('Failed to calculate route. Please try again.');
        } finally {
            setIsRouting(false);
        }
    };

    return (
        <DashboardLayout>
            <Header
                title="Geospatial Intelligence Terminal"
                subtitle="High-precision risk mapping & terrain analysis"
                notificationCount={4}
            />

            <div className="relative w-full h-[calc(100vh-80px)] overflow-hidden">
                {/* Main Map Canvas */}
                <div className="absolute inset-0 z-0">
                    {isLoading ? (
                        <div className="w-full h-full bg-navy-950 flex flex-col items-center justify-center gap-4">
                            <Loader2 className="w-10 h-10 text-blue-500 animate-spin" />
                            <p className="text-foreground/60 font-medium italic tracking-wider">
                                Initializing Terrain Engine...
                            </p>
                        </div>
                    ) : error ? (
                        <div className="w-full h-full bg-navy-950 flex flex-col items-center justify-center gap-4 p-8 text-center">
                            <AlertCircle className="w-12 h-12 text-red-500 opacity-50" />
                            <h2 className="text-xl font-bold text-foreground">Data Synchronization Error</h2>
                            <p className="text-foreground/40 max-w-md">
                                {error}
                            </p>
                        </div>
                    ) : (
                        <InteractiveMap
                            layers={layers}
                            showFloodLayer={showFlood}
                            showLandslideLayer={showLandslide}
                            showFloodGrid={showFloodGrid}
                            evacuationRoute={routeData?.route}
                            simulationData={simData}
                        />
                    )}
                </div>

                {/* Left Controls Overlay */}
                <div className="absolute left-6 top-6 z-10 flex flex-col gap-6">
                    <LayerControl
                        showFlood={showFlood}
                        setShowFlood={setShowFlood}
                        showLandslide={showLandslide}
                        setShowLandslide={setShowLandslide}
                        showSeismic={showSeismic}
                        setShowSeismic={setShowSeismic}
                        showFloodGrid={showFloodGrid}
                        setShowFloodGrid={setShowFloodGrid}
                    />
                </div>

                {/* Right Controls Overlay */}
                <div className="absolute right-6 top-6 z-10 flex flex-col gap-4">
                    <EvacuationRoutePanel
                        onCalculate={handleCalculateRoute}
                        isLoading={isRouting}
                        routeInfo={routeData ? {
                            distance: `${(routeData.distance / 1000).toFixed(1)} km`,
                            time: `${Math.round(routeData.estimatedTime / 60)} mins`,
                            destination: routeData.safeZones?.[0]?.name || 'Safe Zone Alpha'
                        } : undefined}
                    />

                    {/* Hydrology Sim Control - Only show if Grid Enabled */}
                    {showFloodGrid && (
                        <div className="h-[calc(100vh-140px)] flex flex-col pointer-events-auto">
                            <SimulationDashboard
                                onUpdate={(updates: any[]) => {
                                    // Accumulate updates
                                    setSimData(prev => {
                                        return updates;
                                    });
                                }}
                            />
                        </div>
                    )}
                </div>

                {/* Bottom Legend Overlay */}
                <div className="absolute bottom-10 left-1/2 -translate-x-1/2 z-10">
                    <div className="bg-navy-900/40 backdrop-blur-xl border border-white/5 py-3 px-8 rounded-full flex items-center gap-8 shadow-2xl">
                        <div className="flex items-center gap-2">
                            <div className="w-3 h-3 rounded-full bg-red-500 shadow-[0_0_8px_rgba(239,68,68,0.5)]"></div>
                            <span className="text-[10px] uppercase font-bold text-foreground/60 tracking-widest">Critical</span>
                        </div>
                        <div className="flex items-center gap-2">
                            <div className="w-3 h-3 rounded-full bg-orange-500"></div>
                            <span className="text-[10px] uppercase font-bold text-foreground/60 tracking-widest">High Risk</span>
                        </div>
                        <div className="flex items-center gap-2">
                            <div className="w-3 h-3 rounded-full bg-blue-500"></div>
                            <span className="text-[10px] uppercase font-bold text-foreground/60 tracking-widest">Flood Zone</span>
                        </div>
                        <div className="flex items-center gap-2">
                            <div className="w-3 h-3 rounded-full bg-green-500"></div>
                            <span className="text-[10px] uppercase font-bold text-foreground/60 tracking-widest">Safe Zones</span>
                        </div>
                    </div>
                </div>
            </div>
        </DashboardLayout>
    );
}
