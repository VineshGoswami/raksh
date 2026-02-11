'use client';

import { useState, useEffect } from 'react';
import dynamic from 'next/dynamic';
import { Card } from '@/components/ui/Card';
import { api } from '@/lib/api';
import { MapLayersResponse } from '@/types/api';
import { Loader2 } from 'lucide-react';

const InteractiveMap = dynamic(
    () => import('@/components/map/InteractiveMap').then((mod) => mod.InteractiveMap),
    {
        ssr: false,
        loading: () => (
            <div className="w-full h-full flex items-center justify-center bg-navy-950">
                <Loader2 className="w-8 h-8 text-blue-500 animate-spin" />
            </div>
        )
    }
);

import { LayerControl } from '@/components/map/LayerControl';

export function MapView() {
    const [layers, setLayers] = useState<MapLayersResponse | undefined>(undefined);
    const [isLoading, setIsLoading] = useState(true);
    const [showFlood, setShowFlood] = useState(true);
    const [showLandslide, setShowLandslide] = useState(true);
    const [showSeismic, setShowSeismic] = useState(false);
    const [showFloodGrid, setShowFloodGrid] = useState(false);

    useEffect(() => {
        const fetchLayers = async () => {
            try {
                const data = await api.getMapLayers();
                setLayers(data);
            } catch (error) {
                console.error('Error fetching map layers:', error);
            } finally {
                setIsLoading(false);
            }
        };
        fetchLayers();
    }, []);

    return (
        <Card className="h-[500px] relative overflow-hidden bg-navy-950">
            {isLoading ? (
                <div className="w-full h-full flex items-center justify-center">
                    <div className="flex flex-col items-center gap-3">
                        <Loader2 className="w-8 h-8 text-blue-500 animate-spin" />
                        <p className="text-foreground/40 text-xs font-mono uppercase tracking-widest">Loading GeoJSON Layers...</p>
                    </div>
                </div>
            ) : (
                <>
                    <InteractiveMap
                        layers={layers}
                        zoom={11}
                        showFloodLayer={showFlood}
                        showLandslideLayer={showLandslide}
                        showFloodGrid={showFloodGrid}
                    />

                    {/* Layer Control */}
                    <div className="absolute top-4 right-4 z-[1000]">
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
                </>
            )}
        </Card>
    );
}
