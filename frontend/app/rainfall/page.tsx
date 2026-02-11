'use client';

import { useState, useEffect } from 'react';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { Header } from '@/components/layout/Header';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { CloudRain, Map as MapIcon, Loader2 } from 'lucide-react';
import { api } from '@/lib/api';
import { socket } from '@/lib/socket';
import { RainfallIntensityResponse } from '@/types/api';
import RadarMap from '@/components/rainfall/RadarMap';

export default function RainfallPage() {
    const [isLoading, setIsLoading] = useState(true);
    const [rainfallData, setRainfallData] = useState<RainfallIntensityResponse | null>(null);
    const [isRadarActive, setIsRadarActive] = useState(false);
    const [isSimulationMode, setIsSimulationMode] = useState(false);
    const [stormCells, setStormCells] = useState<any[]>([]);
    const [impactedVillages, setImpactedVillages] = useState<string[]>([]);

    useEffect(() => {
        const fetchData = async () => {
            try {
                const [data, status] = await Promise.all([
                    api.getRainfallIntensity(),
                    fetch(`${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000'}/api/dashboard/simulation/status`).then(res => res.json())
                ]);
                setRainfallData(data);
                setIsSimulationMode(status.isSimulationMode);
                if (data.stormCells) setStormCells(data.stormCells);
            } catch (err) {
                console.error("Failed to fetch rainfall data", err);
            } finally {
                setIsLoading(false);
            }
        };

        fetchData();

        // Socket for real-time updates
        socket.on('dashboard:rainfall', (data: Partial<RainfallIntensityResponse> & { isLive?: boolean, stormCells?: any[], impactedVillages?: string[] }) => {
            setRainfallData((prev) => prev ? { ...prev, ...data as any } : data as RainfallIntensityResponse);
            if (data.isLive !== undefined) {
                setIsSimulationMode(!data.isLive);
            }
            if (data.stormCells) {
                setStormCells(data.stormCells);
            }
            if (data.impactedVillages) {
                setImpactedVillages(data.impactedVillages);
            }
        });

        return () => {
            socket.off('dashboard:rainfall');
        };
    }, []);

    const handleToggleSimulation = async () => {
        try {
            const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000'}/api/dashboard/simulation/toggle`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ enabled: !isSimulationMode })
            });
            const result = await response.json();
            setIsSimulationMode(result.isSimulationMode);
        } catch (err) {
            console.error("Failed to toggle simulation mode", err);
        }
    };

    return (
        <DashboardLayout>
            <div className="relative h-[calc(100vh-64px)] w-full overflow-hidden bg-[#050510]">
                {/* FULL SCREEN RADAR BACKGROUND */}
                <div className="absolute inset-0 z-0">
                    <RadarMap
                        stormCells={stormCells}
                        isRadarActive={isRadarActive}
                    />

                    {!isRadarActive && (
                        <div className="absolute inset-0 bg-[#050510]/60 backdrop-blur-sm z-10 flex items-center justify-center">
                            <div className="text-center animate-in fade-in zoom-in duration-700">
                                <div className="bg-blue-500/10 p-10 rounded-full mb-6 border border-blue-500/20 shadow-[0_0_50px_rgba(59,130,246,0.2)] backdrop-blur-xl">
                                    <MapIcon className="w-20 h-20 text-blue-400/80" />
                                </div>
                                <h3 className="text-3xl font-bold text-white mb-3 tracking-tighter">METEOROLOGICAL RADAR</h3>
                                <p className="text-blue-300/60 text-sm font-medium tracking-wide uppercase">Initialize topographical scan to begin monitoring</p>
                                <Button
                                    onClick={() => setIsRadarActive(true)}
                                    className="mt-8 bg-blue-600 hover:bg-blue-500 text-white px-10 rounded-full font-bold tracking-widest text-xs h-12 shadow-[0_0_20px_rgba(59,130,246,0.4)]"
                                >
                                    INITIALIZE SCAN
                                </Button>
                            </div>
                        </div>
                    )}
                </div>

                {/* FLOATING HEADER HUD */}
                <div className="absolute top-6 left-6 right-6 z-30 flex justify-between items-start pointer-events-none">
                    <div className="bg-black/40 backdrop-blur-xl border border-white/10 p-6 rounded-2xl pointer-events-auto shadow-2xl">
                        <h1 className="text-2xl font-black text-white tracking-tighter flex items-center gap-3">
                            <CloudRain className="w-8 h-8 text-blue-400" />
                            PRECIPITATION COMMAND
                        </h1>
                        <p className="text-[10px] text-blue-300/60 font-bold uppercase tracking-[0.2em] mt-1 ml-11">
                            {isSimulationMode ? 'HISTORICAL DATA RECONSTRUCTION' : 'LIVE SATELLITE TELEMETRY [GMA-NORTH]'}
                        </p>
                    </div>

                    <div className="flex gap-3 pointer-events-auto">
                        <div className="bg-black/40 backdrop-blur-xl border border-white/10 px-6 py-4 rounded-2xl flex items-center gap-6 shadow-2xl">
                            <div className="flex flex-col">
                                <span className="text-[9px] text-gray-500 font-bold uppercase tracking-widest mb-1">Status</span>
                                <div className="flex items-center gap-2">
                                    <div className={`w-2 h-2 rounded-full ${isSimulationMode ? 'bg-amber-500 animate-pulse' : 'bg-emerald-500 shadow-[0_0_8px_#10b981]'}`} />
                                    <span className={`text-xs font-black tracking-widest ${isSimulationMode ? 'text-amber-500' : 'text-emerald-500'}`}>
                                        {isSimulationMode ? 'SIMULATING' : 'OPERATIONAL'}
                                    </span>
                                </div>
                            </div>
                            <div className="w-px h-8 bg-white/10" />
                            <div className="flex flex-col">
                                <span className="text-[9px] text-gray-500 font-bold uppercase tracking-widest mb-1">Intensity</span>
                                <span className="text-xl font-black text-white font-mono">
                                    {rainfallData?.current || '0.0'} <span className="text-[10px] text-gray-400">mm/h</span>
                                </span>
                            </div>
                        </div>
                    </div>
                </div>

                {/* LEFT CONTROL HUD */}
                <div className="absolute left-6 bottom-8 z-30 flex flex-col gap-4">
                    <div className="bg-black/40 backdrop-blur-xl border border-white/10 p-2 rounded-2xl flex flex-col gap-2 shadow-2xl">
                        <Button variant="ghost" className="w-12 h-12 hover:bg-white/10 text-white rounded-xl text-xl font-light p-0">+</Button>
                        <Button variant="ghost" className="w-12 h-12 hover:bg-white/10 text-white rounded-xl text-xl font-light p-0">-</Button>
                    </div>

                    <div className="bg-black/40 backdrop-blur-xl border border-white/10 p-4 rounded-2xl shadow-2xl space-y-4">
                        <Button
                            onClick={handleToggleSimulation}
                            className={`w-full h-12 rounded-xl px-6 font-black transition-all duration-300 text-[10px] tracking-widest ${isSimulationMode ? 'bg-amber-500 text-black hover:bg-amber-400' : 'bg-white/5 text-gray-400 border border-white/10 hover:text-white'}`}
                        >
                            {isSimulationMode ? 'DISABLE SIMULATION' : 'START SIMULATION'}
                        </Button>
                        <Button
                            onClick={() => setIsRadarActive(!isRadarActive)}
                            className={`w-full h-12 rounded-xl px-6 font-black transition-all duration-300 text-[10px] tracking-widest ${isRadarActive ? 'bg-emerald-600 text-white shadow-[0_0_20px_rgba(16,185,129,0.3)]' : 'bg-white/5 text-gray-400 border border-white/10 hover:text-white'}`}
                        >
                            {isRadarActive ? 'DEACTIVATE RADAR' : 'ACTIVATE RADAR'}
                        </Button>
                    </div>
                </div>

                {/* RIGHT IMPACT HUD */}
                <div className="absolute right-6 bottom-8 z-30 w-72 flex flex-col gap-6">
                    {/* Village Threat HUD */}
                    {isRadarActive && (
                        <div className="bg-black/60 backdrop-blur-2xl border border-red-500/30 p-6 rounded-3xl shadow-[0_0_40px_rgba(239,68,68,0.1)] animate-in slide-in-from-right duration-500">
                            <div className="flex items-center justify-between mb-4">
                                <h3 className="text-xs font-black text-red-400 tracking-[0.2em] uppercase">Impacted Zones</h3>
                                <div className="px-2 py-0.5 bg-red-500/20 rounded text-[8px] font-bold text-red-400 animate-pulse">LIVE</div>
                            </div>
                            <div className="space-y-3">
                                {impactedVillages.length > 0 ? (
                                    impactedVillages.map(v => (
                                        <div key={v} className="group relative flex items-center justify-between bg-white/5 p-3 rounded-xl border border-white/5 hover:border-red-500/30 transition-all">
                                            <div className="flex flex-col">
                                                <span className="text-xs font-bold text-white tracking-tight">{v}</span>
                                                <span className="text-[8px] text-gray-500 font-mono">SETTLEMENT_ID_{Math.floor(Math.random() * 900)}</span>
                                            </div>
                                            <div className="flex flex-col items-end">
                                                <span className="text-[10px] text-red-500 font-black">CRITICAL</span>
                                                <span className="text-[8px] text-white/20 font-mono">EVAQ_REQ</span>
                                            </div>
                                        </div>
                                    ))
                                ) : (
                                    <div className="text-center py-6 border-2 border-dashed border-white/5 rounded-2xl">
                                        <p className="text-[10px] text-gray-500 font-bold uppercase tracking-widest">No Settlements in Path</p>
                                    </div>
                                )}
                            </div>
                        </div>
                    )}

                    {/* Legend HUD */}
                    <div className="bg-black/40 backdrop-blur-xl border border-white/10 p-6 rounded-3xl shadow-2xl">
                        <h3 className="text-[10px] font-black text-gray-400 tracking-[0.2em] uppercase mb-4">Radar Legend</h3>
                        <div className="space-y-4">
                            {[
                                { label: 'Extreme', color: 'bg-red-500', range: '> 50 mm/h' },
                                { label: 'Heavy', color: 'bg-amber-500', range: '20 - 50 mm/h' },
                                { label: 'Moderate', color: 'bg-blue-500', range: '5 - 20 mm/h' },
                                { label: 'Light', color: 'bg-cyan-500', range: '< 5 mm/h' }
                            ].map((item) => (
                                <div key={item.label} className="flex items-center justify-between group">
                                    <div className="flex items-center gap-3">
                                        <div className={`w-3 h-3 rounded-full ${item.color} group-hover:scale-125 transition-transform duration-300 shadow-[0_0_10px_currentColor]`} />
                                        <span className="text-[10px] font-bold text-gray-300">{item.label}</span>
                                    </div>
                                    <span className="text-[10px] font-mono text-gray-500">{item.range}</span>
                                </div>
                            ))}
                        </div>
                    </div>
                </div>

                {/* RADAR SWEEP LINE (Visual Flair) */}
                {isRadarActive && (
                    <div className="absolute top-8 left-8 bg-black/40 backdrop-blur-md border border-emerald-500/30 px-4 py-2 rounded-lg font-mono text-emerald-400 text-[10px] flex items-center gap-3 z-30">
                        <span className="relative flex h-2 w-2">
                            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                            <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
                        </span>
                        SYS_SCAN: S7_RECON // {isSimulationMode ? 'ALPHA' : 'STABLE'}
                    </div>
                )}
            </div>
        </DashboardLayout>
    );
}
