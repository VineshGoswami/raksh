'use client';

import { useState, useEffect } from 'react';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { Header } from '@/components/layout/Header';
import { RiskModelCard } from '@/components/ai-intelligence/RiskModelCard';
import { ConsensusPanel } from '@/components/ai-intelligence/ConsensusPanel';
import { SystemStats } from '@/components/ai-intelligence/SystemStats';
import { EarthView } from '@/components/ai-intelligence/EarthView';
import { Button } from '@/components/ui/Button';
import { FileText, History, Loader2, Brain, Activity, ShieldCheck } from 'lucide-react';
import { api } from '@/lib/api';
import { socket } from '@/lib/socket';
import { RiskPrediction, VulnerabilityRankingsResponse, SystemHealthResponse } from '@/types/api';

export default function AIIntelligencePage() {
    const [prediction, setPrediction] = useState<RiskPrediction | null>(null);
    const [rankings, setRankings] = useState<VulnerabilityRankingsResponse | null>(null);
    const [health, setHealth] = useState<SystemHealthResponse | null>(null);
    const [isLoading, setIsLoading] = useState(true);
    const [trainingState, setTrainingState] = useState<any>(null);
    const [isTraining, setIsTraining] = useState(false);
    const [rainfall, setRainfall] = useState(0.0);
    const [safeRouteLink, setSafeRouteLink] = useState<string>('');

    const fetchAIData = async () => {
        try {
            setIsLoading(true);
            const [predData, rankData, healthData] = await Promise.all([
                api.getCurrentPrediction(),
                api.getVulnerabilityRankings(),
                api.getSystemHealth()
            ]);

            setPrediction(predData || {
                floodRisk: 45,
                landslideRisk: 30,
                overallRisk: 45,
                confidence: 88,
                factors: [],
                timestamp: new Date().toISOString(),
                explanation: "Neural systems operational."
            });

            setRankings(rankData);
            setHealth(healthData);

            const status = await api.getTrainingStatus();
            setTrainingState(status);

            const routeData = await api.getEvacuationRoute([30.375, 78.435]);
            if (routeData?.googleMapsLink) setSafeRouteLink(routeData.googleMapsLink);

        } catch (error) {
            console.error('Error fetching AI data:', error);
        } finally {
            setIsLoading(false);
        }
    };

    useEffect(() => {
        fetchAIData();

        socket.on('dashboard:realtime_update', (data: any) => {
            const ACTIVE_REGION = "Tehri Garhwal";
            const isFloodMatch = data.flood && (data.flood.district === ACTIVE_REGION);
            const isLandslideMatch = data.landslide && (data.landslide.city === ACTIVE_REGION);

            if (isFloodMatch || isLandslideMatch) {
                setPrediction(prev => ({
                    floodRisk: isFloodMatch ? data.flood.riskScore : (prev?.floodRisk || 0),
                    landslideRisk: isLandslideMatch ? data.landslide.riskScore : (prev?.landslideRisk || 0),
                    overallRisk: Math.max(isFloodMatch ? data.flood.riskScore : 0, isLandslideMatch ? data.landslide.riskScore : 0),
                    confidence: 85 + (data.flood?.riskScore > 50 ? 5 : 0),
                    factors: prev?.factors || [],
                    timestamp: new Date().toISOString(),
                    explanation: "Real-time AI monitoring active."
                }));
            }
        });

        socket.on('dashboard:rainfall', (data: any) => {
            if (data?.current) setRainfall(parseFloat(data.current));
        });

        socket.on('dashboard:health', (data: any) => {
            if (data) {
                setHealth(prev => {
                    if (!prev) return prev;
                    return {
                        ...prev,
                        latency: data.latency || '45ms',
                        sensors: { ...prev.sensors, active: data.activeSensors || 0 }
                    };
                });
            }
        });

        const interval = setInterval(async () => {
            const status = await api.getTrainingStatus();
            setTrainingState(status);
            if (status.is_training) setIsTraining(true);
            else if (isTraining) {
                setIsTraining(false);
                fetchAIData();
            }
        }, 3000);

        return () => {
            socket.off('dashboard:realtime_update');
            socket.off('dashboard:rainfall');
            socket.off('dashboard:health');
            clearInterval(interval);
        };
    }, [isTraining]);

    return (
        <DashboardLayout>
            <Header title="Disaster AI Intelligence Panel" />

            <main className="p-6 space-y-6 bg-[#0a0a1a] min-h-screen">
                {/* Advanced Modules Link */}
                <div className="bg-gradient-to-r from-blue-600/20 to-purple-600/20 border border-blue-500/30 rounded-2xl p-4">
                    <div className="flex items-center justify-between">
                        <div>
                            <h3 className="text-lg font-bold text-white mb-1">Advanced Analytics Modules</h3>
                            <p className="text-sm text-slate-400">
                                River morphology, trust index, ensemble predictions & system health
                            </p>
                        </div>
                        <a
                            href="/ai-intelligence-advanced"
                            className="px-6 py-3 bg-blue-600 hover:bg-blue-700 text-white rounded-xl font-semibold transition-colors flex items-center gap-2"
                        >
                            <Brain className="w-5 h-5" />
                            View Advanced Modules
                        </a>
                    </div>
                </div>

                <SystemStats
                    satellites={{ online: 4, total: 6 }}
                    sensors={{ active: health?.sensors.active || 0, total: 100 }}
                    latency={parseInt(health?.latency || '45')}
                    teams={12}
                />

                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                    {/* Primary Predictions */}
                    <div className="lg:col-span-2 space-y-6">
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                            <RiskModelCard
                                model={{
                                    name: "Flood Risk Analysis",
                                    type: "flood",
                                    probability: prediction?.floodRisk || 0,
                                    confidence: prediction?.confidence || 0,
                                    precision: 92,
                                    status: (prediction?.floodRisk || 0) > 80 ? "CRITICAL" : "MONITOR",
                                    lastUpdate: prediction?.timestamp || new Date().toISOString(),
                                    description: "Neural analysis of river gauges and precipitation trends."
                                }}
                            />
                            <RiskModelCard
                                model={{
                                    name: "Landslide Prediction",
                                    type: "landslide",
                                    probability: prediction?.landslideRisk || 0,
                                    confidence: prediction?.confidence || 0,
                                    precision: 88,
                                    status: (prediction?.landslideRisk || 0) > 70 ? "HIGH PROBABILITY" : "STABLE",
                                    lastUpdate: prediction?.timestamp || new Date().toISOString(),
                                    description: "Slope stability monitoring based on soil moisture and seismic telemetry."
                                }}
                            />
                        </div>

                        {/* Earth Analytics View */}
                        <div className="min-h-[400px]">
                            <EarthView />
                        </div>
                    </div>

                    {/* Secondary Analytics */}
                    <div className="space-y-6">
                        <ConsensusPanel rainfall={rainfall} safeRouteLink={safeRouteLink} />

                        {/* Training State Card */}
                        <div className="bg-gradient-to-br from-[#1a1a3a] to-[#0f0f2a] border border-blue-500/20 p-6 rounded-3xl shadow-xl">
                            <div className="flex items-center justify-between mb-6">
                                <h3 className="text-sm font-black text-blue-400 uppercase tracking-widest">Model Training</h3>
                                {isTraining ? (
                                    <span className="flex h-2 w-2 rounded-full bg-blue-500 animate-ping"></span>
                                ) : (
                                    <ShieldCheck className="w-4 h-4 text-emerald-500" />
                                )}
                            </div>

                            {isTraining ? (
                                <div className="space-y-4">
                                    <div className="flex justify-between text-xs text-blue-200">
                                        <span>Training in progress...</span>
                                        <span>{(trainingState?.accuracy * 100).toFixed(1)}% Acc</span>
                                    </div>
                                    <div className="h-2 bg-blue-900/40 rounded-full overflow-hidden">
                                        <div
                                            className="h-full bg-blue-500 transition-all duration-500"
                                            style={{ width: `${(trainingState?.epochs_completed / trainingState?.total_epochs) * 100}%` }}
                                        />
                                    </div>
                                    <p className="text-[10px] text-blue-300/60 font-mono italic">
                                        Optimizing weights for Tehri district topography...
                                    </p>
                                </div>
                            ) : (
                                <div className="space-y-4">
                                    <p className="text-xs text-gray-400 leading-relaxed">
                                        Active models are trained on historical monsoon data (2010-2024) and optimized for high-altitude sensor telemetry.
                                    </p>
                                    <Button
                                        onClick={() => api.startTraining()}
                                        className="w-full bg-blue-600/20 hover:bg-blue-600/40 text-blue-400 border border-blue-500/30 rounded-2xl h-11 font-bold text-xs"
                                    >
                                        RE-OPTIMIZE MODEL
                                    </Button>
                                </div>
                            )}
                        </div>

                        {/* Recent Alerts Feed (Mocked for dashboard depth) */}
                        <div className="bg-[#111122] border border-white/5 p-6 rounded-3xl">
                            <h3 className="text-xs font-black text-gray-500 uppercase tracking-widest mb-4">Inference History</h3>
                            <div className="space-y-4">
                                <div className="flex items-center gap-3 p-3 bg-white/5 rounded-2xl border border-white/5">
                                    <div className="w-2 h-2 rounded-full bg-amber-500" />
                                    <div className="flex flex-col">
                                        <span className="text-xs font-bold text-white">Landslide Risk Detected</span>
                                        <span className="text-[10px] text-gray-500">Madan Negi - 10m ago</span>
                                    </div>
                                </div>
                                <div className="flex items-center gap-3 p-3 bg-white/5 rounded-2xl border border-white/5">
                                    <div className="w-2 h-2 rounded-full bg-emerald-500" />
                                    <div className="flex flex-col">
                                        <span className="text-xs font-bold text-white">System Calibration Done</span>
                                        <span className="text-[10px] text-gray-500">Global - 45m ago</span>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </main>
        </DashboardLayout>
    );
}

