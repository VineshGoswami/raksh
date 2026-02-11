'use client';

import { useState, useEffect } from 'react';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { Header } from '@/components/layout/Header';
import dynamic from 'next/dynamic';
import { AdvancedDashboard } from '@/components/simulation/AdvancedDashboard';
import { SimulationTimeline } from '@/components/simulation/SimulationTimeline';

const SimulationGridMap = dynamic<any>(
    () => import('@/components/simulation/SimulationGridMap').then((mod) => mod.SimulationGridMap),
    { ssr: false }
);

export default function SimulationPage() {
    const [currentTime, setCurrentTime] = useState(0);
    const [rainfall, setRainfall] = useState(12.6);
    const [isPlaying, setIsPlaying] = useState(false);
    const [simulationState, setSimulationState] = useState<any>(null);

    // Mock simulation loop
    useEffect(() => {
        let interval: NodeJS.Timeout;
        if (isPlaying) {
            interval = setInterval(() => {
                setCurrentTime(prev => (prev + 1) % 73);
            }, 500); // 500ms per "hour" for high-impact demo
        }
        return () => clearInterval(interval);
    }, [isPlaying]);

    return (
        <DashboardLayout>
            <div className="flex flex-col h-full bg-[#05080c] text-white overflow-hidden relative">
                {/* Header Area */}
                <div className="absolute top-4 left-4 z-50 flex items-center gap-4">
                    <div className="w-8 h-8 bg-indigo-600 rounded flex items-center justify-center font-bold shadow-lg shadow-indigo-600/20 text-white">R</div>
                    <div className="text-xs font-bold uppercase tracking-widest text-white">
                        Tehri Garhwal District • Flood Monitoring System • RakshaDhara
                    </div>
                </div>

                {/* Main Content: Map + Dashboard */}
                <div className="flex flex-1 relative min-h-0">
                    {/* Map Area (75%) */}
                    <div className="flex-[3] relative border-r border-white/5">
                        <SimulationGridMap
                            currentTime={currentTime}
                            isPlaying={isPlaying}
                        />

                        {/* Bottom Floating Legend */}
                        <div className="absolute bottom-6 left-4 p-4 bg-navy-950/80 backdrop-blur-md rounded border border-white/10 text-[10px] space-y-2 z-20">
                            <div className="text-foreground/40 uppercase font-bold tracking-tighter">Alert Level</div>
                            <div className="grid grid-cols-1 gap-1">
                                <div className="flex items-center gap-2"><span className="w-3 h-3 bg-green-500 rounded-sm"></span> None</div>
                                <div className="flex items-center gap-2"><span className="w-3 h-3 bg-yellow-500 rounded-sm"></span> Watch</div>
                                <div className="flex items-center gap-2"><span className="w-3 h-3 bg-orange-500 rounded-sm"></span> Warning</div>
                                <div className="flex items-center gap-2"><span className="w-3 h-3 bg-red-500 rounded-sm"></span> Emergency</div>
                                <div className="flex items-center gap-2"><span className="w-3 h-3 bg-gray-500 rounded-sm"></span> Suppressed</div>
                                <div className="flex items-center gap-2"><span className="w-3 h-3 border border-dashed border-cyan-400 rounded-sm"></span> Evac Route</div>
                            </div>
                        </div>
                    </div>

                    {/* Dashboard Area (25%) */}
                    <div className="flex-1 min-w-[380px] h-full overflow-y-auto bg-[#0a0f18]/80 backdrop-blur-xl border-l border-white/10 z-30 shadow-2xl">
                        <AdvancedDashboard
                            currentTime={currentTime}
                            rainfall={rainfall}
                            isPlaying={isPlaying}
                            onPlayPause={() => setIsPlaying(!isPlaying)}
                        />
                    </div>
                </div>

                {/* Bottom Timeline */}
                <div className="h-20 bg-[#0a0f18] border-t border-white/10 px-8 flex flex-col justify-center z-40">
                    <SimulationTimeline
                        currentTime={currentTime}
                        rainfall={rainfall}
                        isPlaying={isPlaying}
                        onPlayPause={() => setIsPlaying(!isPlaying)}
                        onTimeChange={setCurrentTime}
                    />
                </div>
            </div>
        </DashboardLayout>
    );
}
