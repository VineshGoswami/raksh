'use client';

import { Card } from '@/components/ui/Card';
import { Layers, CheckCircle2, Circle } from 'lucide-react';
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
        <Card className="p-4 bg-[var(--glass-bg)] backdrop-blur-md border-[var(--navy-700)]/30 w-64 shadow-[0_10px_40px_rgba(0,0,0,0.5)] border border-indigo-500/10">
            <div className="flex items-center gap-2 mb-4 border-b border-navy-700/30 pb-3">
                <Layers className="w-4 h-4 text-indigo-400" />
                <h3 className="text-sm font-bold text-foreground uppercase tracking-wider">Map Layers</h3>
            </div>

            <div className="space-y-3">
                {layers.map((layer) => (
                    <button
                        key={layer.id}
                        onClick={() => layer.setter(!layer.active)}
                        className="flex items-center justify-between w-full group transition-all"
                    >
                        <div className="flex items-center gap-3">
                            <div className={cn("transition-colors", layer.active ? layer.color : "text-foreground/20")}>
                                {layer.active ? (
                                    <CheckCircle2 className="w-5 h-5 shadow-[0_0_10px_rgba(99,102,241,0.2)]" />
                                ) : (
                                    <Circle className="w-5 h-5 opacity-40 group-hover:opacity-100" />
                                )}
                            </div>
                            <span className={cn(
                                "text-xs font-bold uppercase tracking-tight transition-colors",
                                layer.active ? "text-foreground" : "text-foreground/40 group-hover:text-foreground/60"
                            )}>
                                {layer.name}
                            </span>
                        </div>
                    </button>
                ))}
            </div>

            <div className="mt-5 pt-3 border-t border-navy-700/30">
                <div className="flex items-center justify-between text-[10px] uppercase tracking-widest text-foreground/30 font-bold">
                    <span>Opacity Control</span>
                    <span className="text-indigo-400/60 font-mono">80%</span>
                </div>
                <div className="mt-2 h-1 w-full bg-navy-800 rounded-full overflow-hidden">
                    <div className="h-full w-[80%] bg-indigo-500/40 rounded-full" />
                </div>
            </div>
        </Card>
    );
}
