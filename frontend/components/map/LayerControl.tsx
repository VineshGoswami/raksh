'use client';

import { Card } from '@/components/ui/Card';
import { Layers, Droplets, Mountain, Activity, LayoutGrid } from 'lucide-react';
import { cn } from '@/lib/utils';

interface LayerControlProps {
    showFlood: boolean;
    setShowFlood: (show: boolean) => void;
    showLandslide: boolean;
    setShowLandslide: (show: boolean) => void;
    showSeismic: boolean;
    setShowSeismic: (show: boolean) => void;
    showFloodGrid: boolean;
    setShowFloodGrid: (show: boolean) => void;
}

export function LayerControl({
    showFlood,
    setShowFlood,
    showLandslide,
    setShowLandslide,
    showSeismic,
    setShowSeismic,
    showFloodGrid,
    setShowFloodGrid
}: LayerControlProps) {
    const layers = [
        {
            id: 'flood',
            name: 'Flood Risk Layers',
            active: showFlood,
            setter: setShowFlood,
            color: 'text-indigo-400'
        },
        {
            id: 'landslide',
            name: 'Landslide Susceptibility',
            active: showLandslide,
            setter: setShowLandslide,
            color: 'text-rose-400'
        },
        {
            id: 'seismic',
            name: 'Seismic Vulnerability',
            active: showSeismic,
            setter: setShowSeismic,
            color: 'text-amber-400'
        },
        {
            id: 'floodGrid',
            name: 'Real-Time Flood Grid',
            active: showFloodGrid,
            setter: setShowFloodGrid,
            color: 'text-blue-400'
        }

    ];

    return (
        <Card className="bg-[#202124] border-0 w-72 shadow-2xl overflow-hidden flex flex-col rounded-xl font-sans ring-1 ring-[#5f6368]/30">
            <div className="flex items-center gap-3 p-4 bg-[#8ab4f8]">
                <Layers className="w-5 h-5 text-[#202124]" />
                <h3 className="text-sm font-bold text-[#202124] uppercase tracking-wider">Map Layers</h3>
            </div>

            <div className="p-4 space-y-4">
                {layers.map((layer) => (
                    <button
                        key={layer.id}
                        onClick={() => layer.setter(!layer.active)}
                        className="flex items-center justify-between w-full group transition-all p-2 rounded-lg hover:bg-[#303134]"
                    >
                        <div className="flex items-center gap-3">
                            <div className={cn(
                                "p-2 rounded-full transition-colors",
                                layer.active ? "bg-[#8ab4f8]/20 text-[#8ab4f8]" : "bg-[#303134] text-[#9aa0a6]"
                            )}>
                                {layer.id === 'flood' && <Droplets className="w-4 h-4" />}
                                {layer.id === 'landslide' && <Mountain className="w-4 h-4" />}
                                {layer.id === 'seismic' && <Activity className="w-4 h-4" />}
                                {layer.id === 'floodGrid' && <LayoutGrid className="w-4 h-4" />}
                            </div>
                            <span className={cn(
                                "text-sm font-medium transition-colors text-left",
                                layer.active ? "text-[#e8eaed]" : "text-[#9aa0a6]"
                            )}>
                                {layer.name}
                            </span>
                        </div>

                        <div className={cn(
                            "w-10 h-5 rounded-full relative transition-colors",
                            layer.active ? "bg-[#8ab4f8]" : "bg-[#5f6368]"
                        )}>
                            <div className={cn(
                                "absolute top-1 w-3 h-3 rounded-full bg-[#202124] transition-all",
                                layer.active ? "left-6" : "left-1"
                            )} />
                        </div>
                    </button>
                ))}

                <div className="mt-4 pt-4 border-t border-[#5f6368]/30">
                    <div className="flex items-center justify-between text-[10px] uppercase tracking-widest text-[#9aa0a6] font-bold mb-2">
                        <span>Opacity Control</span>
                        <span className="text-[#8ab4f8] font-mono">80%</span>
                    </div>
                    <div className="h-1.5 w-full bg-[#303134] rounded-full overflow-hidden">
                        <div className="h-full w-[80%] bg-[#8ab4f8] rounded-full shadow-[0_0_8px_rgba(138,180,248,0.5)]" />
                    </div>
                </div>
            </div>
        </Card>
    );
}
