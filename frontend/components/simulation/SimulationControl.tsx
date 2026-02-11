'use client';

import { useState, useEffect, useRef } from 'react';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Play, Pause, RotateCcw, CloudRain, Activity } from 'lucide-react';
import { cn } from '@/lib/utils';

interface SimulationControlProps {
    onUpdate: (updates: any[]) => void;
}

export function SimulationControl({ onUpdate }: SimulationControlProps) {
    const [isPlaying, setIsPlaying] = useState(false);
    const [rainfall, setRainfall] = useState(100); // mm/hr (Default to MAX for Demo)
    const [stats, setStats] = useState({
        volume: 0,
        maxDepth: 0,
        floodedCells: 0,
        avgDuration: 0
    });
    const [isInitialized, setIsInitialized] = useState(false);
    const intervalRef = useRef<NodeJS.Timeout | null>(null);

    // Initialize Simulation on Mount
    useEffect(() => {
        const initSim = async () => {
            try {
                await fetch('http://localhost:8000/simulate/initialize', { method: 'POST' });
                setIsInitialized(true);
            } catch (e) {
                console.error("Failed to init simulation", e);
            }
        };
        initSim();
    }, []);

    // Simulation Loop
    useEffect(() => {
        if (isPlaying && isInitialized) {
            intervalRef.current = setInterval(async () => {
                try {
                    const res = await fetch('http://localhost:8000/simulate/step', {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({
                            rainfall_intensity: rainfall,
                            duration_steps: 5 // Process 5 mins per tick
                        })
                    });

                    const data = await res.json();

                    if (data.step_stats) {
                        setStats({
                            volume: data.step_stats.total_water_volume_m3,
                            maxDepth: data.step_stats.max_depth_m,
                            floodedCells: data.step_stats.flooded_cells_count,
                            avgDuration: data.step_stats.avg_flood_duration_min || 0
                        });
                    }

                    if (data.updates && data.updates.length > 0) {
                        onUpdate(data.updates);
                    }
                } catch (e) {
                    console.error("Sim step failed", e);
                    setIsPlaying(false);
                }
            }, 1000); // 1 sec tick
        } else {
            if (intervalRef.current) clearInterval(intervalRef.current);
        }

        return () => {
            if (intervalRef.current) clearInterval(intervalRef.current);
        };
    }, [isPlaying, isInitialized, rainfall, onUpdate]);

    const handleReset = async () => {
        setIsPlaying(false);
        try {
            await fetch('http://localhost:8000/simulate/reset', { method: 'POST' });
            setStats({ volume: 0, maxDepth: 0, floodedCells: 0, avgDuration: 0 });
            onUpdate([]); // Clear map
        } catch (e) {
            console.error("Reset failed", e);
        }
    };

    return (
        <Card className="p-4 bg-[var(--glass-bg)] backdrop-blur-md border-[var(--navy-700)]/30 w-80 shadow-2xl">
            <div className="flex items-center gap-2 mb-4 border-b border-navy-700/30 pb-3">
                <Activity className="w-4 h-4 text-cyan-400" />
                <h3 className="text-sm font-bold text-foreground uppercase tracking-wider">Hydrology Sim</h3>
                {isPlaying && <span className="ml-auto flex h-2 w-2 relative">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-cyan-400 opacity-75"></span>
                    <span className="relative inline-flex rounded-full h-2 w-2 bg-cyan-500"></span>
                </span>}
            </div>

            <div className="space-y-6">
                {/* Rainfall Control */}
                <div className="space-y-3">
                    <div className="flex justify-between text-xs font-medium text-foreground/70">
                        <div className="flex items-center gap-1">
                            <CloudRain className="w-3 h-3" />
                            <span>Rainfall Intensity</span>
                        </div>
                        <span className="text-cyan-400 font-mono">{rainfall} mm/hr</span>
                    </div>

                    <input
                        type="range"
                        min="0"
                        max="100"
                        step="5"
                        value={rainfall}
                        onChange={(e) => setRainfall(Number(e.target.value))}
                        className="w-full h-2 bg-navy-900 rounded-lg appearance-none cursor-pointer accent-cyan-500"
                    />

                    <div className="flex justify-between text-[10px] text-foreground/30 uppercase font-bold tracking-wider">
                        <span>Drizzle</span>
                        <span>Heavy</span>
                        <span>Storm</span>
                    </div>
                </div>

                {/* Controls */}
                <div className="flex gap-2">
                    <Button
                        onClick={() => setIsPlaying(!isPlaying)}
                        variant={isPlaying ? "danger" : "primary"}
                        className={cn("flex-1", isPlaying ? "bg-rose-500/20 text-rose-400 hover:bg-rose-500/30" : "bg-cyan-500/20 text-cyan-400 hover:bg-cyan-500/30")}
                    >
                        {isPlaying ? <><Pause className="w-4 h-4 mr-2" /> Pause</> : <><Play className="w-4 h-4 mr-2" /> Simulate</>}
                    </Button>

                    <Button
                        onClick={handleReset}
                        variant="ghost"
                        size="md"
                        className="bg-white/5 hover:bg-white/10 text-foreground/60 w-12 px-0"
                        title="Reset Simulation"
                    >
                        <RotateCcw className="w-4 h-4" />
                    </Button>
                </div>

                {/* Live Stats */}
                <div className="grid grid-cols-2 gap-2 pt-2 border-t border-navy-700/30">
                    <div className="bg-navy-900/50 p-2 rounded border border-white/5">
                        <div className="text-[10px] text-foreground/40 uppercase font-bold mb-1">Flooded Cells</div>
                        <div className="text-lg font-mono text-cyan-400 leading-none">{stats.floodedCells}</div>
                    </div>
                    <div className="bg-navy-900/50 p-2 rounded border border-white/5">
                        <div className="text-[10px] text-foreground/40 uppercase font-bold mb-1">Max Depth</div>
                        <div className="text-lg font-mono text-blue-400 leading-none">{stats.maxDepth.toFixed(2)}m</div>
                    </div>
                    <div className="col-span-2 bg-navy-900/50 p-2 rounded border border-white/5 flex justify-between items-center">
                        <div className="text-[10px] text-foreground/40 uppercase font-bold">Avg Flood Duration</div>
                        <div className="text-lg font-mono text-amber-400 leading-none">{stats.avgDuration.toFixed(1)} <span className="text-xs text-foreground/30">min</span></div>
                    </div>
                </div>
            </div>
        </Card>
    );
}
