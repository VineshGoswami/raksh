'use client';

import { useState, useEffect, useRef } from 'react';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Play, Pause, RotateCcw, CloudRain, Activity, ChevronRight, ChevronLeft } from 'lucide-react';
import { cn } from '@/lib/utils';
import { SimulationStats } from '@/types/simulation';
import { GridMetadata, CellAnalysis, PipelineDecisionLog, EvaluationSummary } from './DashboardWidgets';

interface SimulationDashboardProps {
    onUpdate: (updates: any[]) => void;
}

export function SimulationDashboard({ onUpdate }: SimulationDashboardProps) {
    const [isPlaying, setIsPlaying] = useState(false);
    const [rainfall, setRainfall] = useState(0); // mm/hr
    const [progress, setProgress] = useState(0);
    const [stats, setStats] = useState<SimulationStats | null>(null);
    const [isInitialized, setIsInitialized] = useState(false);
    const intervalRef = useRef<NodeJS.Timeout | null>(null);

    // Initialize Simulation on Mount
    useEffect(() => {
        const initSim = async () => {
            try {
                const res = await fetch('http://localhost:8000/simulate/initialize', { method: 'POST' });
                const data = await res.json();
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
                            duration_steps: 5
                        })
                    });

                    const data = await res.json();

                    if (data.step_stats) {
                        setStats(data.step_stats);
                        setProgress(prev => (prev + 1) % 100);
                    }

                    if (data.updates && data.updates.length > 0) {
                        onUpdate(data.updates);
                    }
                } catch (e) {
                    console.error("Sim step failed", e);
                    setIsPlaying(false);
                }
            }, 1000);
        } else {
            if (intervalRef.current) clearInterval(intervalRef.current);
        }

        return () => {
            if (intervalRef.current) clearInterval(intervalRef.current);
        };
    }, [isPlaying, isInitialized, rainfall, onUpdate]);

    const handleReset = async () => {
        setIsPlaying(false);
        setProgress(0);
        try {
            await fetch('http://localhost:8000/simulate/reset', { method: 'POST' });
            setStats(null);
            onUpdate([]);
        } catch (e) {
            console.error("Reset failed", e);
        }
    };

    return (
        <Card className="flex flex-col gap-4 p-4 bg-navy-950/90 backdrop-blur-xl border-navy-700/50 w-[400px] h-full shadow-2xl overflow-y-auto">
            {/* Header */}
            <div className="flex items-center justify-between border-b border-white/10 pb-2">
                <div className="flex items-center gap-2">
                    <Activity className="w-4 h-4 text-cyan-400" />
                    <h3 className="text-sm font-bold text-white uppercase tracking-wider">Hydrology Engine</h3>
                </div>
                <div className="flex gap-2">
                    <Button
                        size="sm"
                        variant="ghost"
                        className={cn("h-6 w-6 p-0", isPlaying ? "text-rose-400 bg-rose-500/10" : "text-cyan-400 bg-cyan-500/10")}
                        onClick={() => setIsPlaying(!isPlaying)}
                    >
                        {isPlaying ? <Pause className="w-3 h-3" /> : <Play className="w-3 h-3" />}
                    </Button>
                    <Button size="sm" variant="ghost" className="h-6 w-6 p-0 hover:bg-white/10" onClick={handleReset}>
                        <RotateCcw className="w-3 h-3 text-foreground/50" />
                    </Button>
                </div>
            </div>

            {/* Widgets Grid */}
            <div className="space-y-4">
                <GridMetadata
                    bbox={stats?.grid_metadata?.bounding_box || "Loading..."}
                    gridSize={stats?.grid_metadata?.grid_size || "--"}
                />

                <CellAnalysis
                    floodRisk={stats?.cell_analysis?.flood_risk || 0}
                    landslideRisk={stats?.cell_analysis?.landslide_risk || 0}
                    confidence={stats?.cell_analysis?.confidence || 0}
                />

                <PipelineDecisionLog logs={stats?.pipeline_decision_log || []} />

                <EvaluationSummary stats={stats?.evaluation_summary} />
            </div>

            {/* Timeline Control */}
            <div className="mt-auto pt-4 border-t border-white/10">
                <div className="flex justify-between text-[10px] text-foreground/50 mb-1 uppercase font-bold">
                    <span>Simulation Timeline</span>
                    <span>T+{progress * 5}m</span>
                </div>
                <div className="relative h-1.5 bg-navy-800 rounded-full overflow-hidden">
                    <div
                        className="absolute top-0 left-0 h-full bg-gradient-to-r from-cyan-500 to-blue-600 transition-all duration-300"
                        style={{ width: `${progress}%` }}
                    />
                </div>

                {/* Rainfall Slider */}
                <div className="mt-4 space-y-2">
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
                        max="150"
                        step="5"
                        value={rainfall}
                        onChange={(e) => setRainfall(Number(e.target.value))}
                        className="w-full h-1.5 bg-navy-800 rounded-lg appearance-none cursor-pointer accent-cyan-500"
                    />
                    <div className="flex justify-between text-[8px] text-foreground/30 uppercase font-bold tracking-wider">
                        <span>Light</span>
                        <span>Heavy</span>
                        <span>Torrential</span>
                    </div>
                </div>
            </div>
        </Card>
    );
}
