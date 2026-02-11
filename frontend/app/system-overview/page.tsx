'use client';

import { useEffect, useState } from 'react';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { Header } from '@/components/layout/Header';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { ProgressBar } from '@/components/ui/ProgressBar';
import { AlertTriangle, MapPin } from 'lucide-react';
import { ConsensusPanel } from '@/components/ai-intelligence/ConsensusPanel';
import { SystemStats } from '@/components/ai-intelligence/SystemStats';
import { EngineStatusCard } from '@/components/ai-intelligence/EngineStatusCard';

interface RiskData {
    floodRisk: number;
    landslideRisk: number;
    confidence: number;
    explanation: string;
    factors: {
        ai_trust_level: string;
        ai_physical_validity: string;
    };
    risk_analysis?: {
        drift_status: string;
        reasons: string[];
    };
}

export default function SystemOverviewPage() {
    const [riskData, setRiskData] = useState<RiskData | null>(null);
    const [engineStatus, setEngineStatus] = useState<any[]>([]);
    const [riskSnapshot, setRiskSnapshot] = useState<any>(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const fetchAllData = async () => {
            try {
                // Fetch Risk Data
                const riskRes = await fetch('http://localhost:5000/api/dashboard/predictions/current?region=tehri-garhwal');
                if (riskRes.ok) setRiskData(await riskRes.json());

                // Fetch Engine Status
                const engineRes = await fetch('http://localhost:5000/api/dashboard/engines/status');
                if (engineRes.ok) setEngineStatus(await engineRes.json());

                // Fetch Risk Snapshot (Landslide/Consensus)
                const snapshotRes = await fetch('http://localhost:5000/api/dashboard/risk/snapshot');
                if (snapshotRes.ok) setRiskSnapshot(await snapshotRes.json());

            } catch (error) {
                console.error("Error fetching dashboard data", error);
            } finally {
                setLoading(false);
            }
        };

        fetchAllData();
        const interval = setInterval(fetchAllData, 2000); // Fast real-time updates
        return () => clearInterval(interval);
    }, []);

    const activities = [
        { time: '14:02:12', source: 'Satellite Sat-X4', event: 'Ingested new topographical data for Sector 7', status: 'Completed' },
        { time: '14:01:45', source: 'Sensor Array 12', event: 'Water level threshold warning detected', status: 'Flagged' },
        { time: '13:58:22', source: 'Weather API', event: 'Updated precipitation forecast model', status: 'Completed' },
    ];

    const systemStats = {
        satellites: { online: 14, total: 16 },
        sensors: { active: 54, total: 60 },
        latency: 12,
        teams: 8
    };

    if (loading && !riskData) {
        return (
            <DashboardLayout>
                <div className="flex h-[calc(100vh-80px)] items-center justify-center flex-col gap-4">
                    <div className="w-12 h-12 border-4 border-indigo-500/30 border-t-indigo-500 rounded-full animate-spin"></div>
                    <p className="text-indigo-400 font-bold animate-pulse uppercase tracking-widest text-xs">Synchronizing Intelligence...</p>
                </div>
            </DashboardLayout>
        );
    }

    const data = riskData || {
        floodRisk: 0,
        landslideRisk: 0,
        confidence: 0,
        explanation: "System offline",
        factors: { ai_trust_level: "Unknown", ai_physical_validity: "Unknown" },
        risk_analysis: { drift_status: "Unknown", reasons: [] }
    };

    return (
        <DashboardLayout>
            <Header
                title="System Overview"
                subtitle="UTC 14:02:45 • OPERATIONAL"
                showNotifications={false}
            />

            <div className="p-8 space-y-6">
                {/* Advanced AI Engines Status Row */}
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                    {Array.isArray(engineStatus) && engineStatus.map((engine, index) => (
                        <EngineStatusCard
                            key={index}
                            name={engine?.name || "Unknown Engine"}
                            status={engine?.status || "Offline"}
                            metrics={engine?.metrics || {}}
                            last_update={engine?.last_update || "N/A"}
                        />
                    ))}
                </div>

                {/* Risk Models Row */}
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                    {/* Flood Risk Model */}
                    <Card>
                        <CardHeader>
                            <div className="flex items-center gap-3 mb-4">
                                <div className="w-12 h-12 bg-blue-500/10 rounded-lg flex items-center justify-center">
                                    <span className="text-2xl">💧</span>
                                </div>
                                <div>
                                    <CardTitle className="text-sm">Flood Risk Model</CardTitle>
                                    <p className="text-xs text-foreground/60">v4.2 • Live Updates</p>
                                </div>
                            </div>
                        </CardHeader>
                        <CardContent>
                            <div className="mb-4">
                                <div className="flex items-baseline gap-2">
                                    <span className="text-6xl font-bold text-foreground">{data.floodRisk}</span>
                                    <span className="text-2xl text-foreground/60">%</span>
                                    <Badge variant={data.floodRisk > 70 ? "warning" : "success"} size="sm">
                                        {data.floodRisk > 70 ? "HIGH PROBABILITY" : "NORMAL LEVELS"}
                                    </Badge>
                                </div>
                                {/* AI Validation Tags */}
                                <div className="flex flex-wrap gap-2 mt-2">
                                    <Badge className="text-teal-400 border-teal-400">
                                        🛡️ Trust: {data?.factors?.ai_trust_level || 'N/A'}
                                    </Badge>
                                    <Badge className="text-blue-400 border-blue-400">
                                        ✅ {data?.factors?.ai_physical_validity === 'Valid' ? 'Physically Validated' : 'Validation Pending'}
                                    </Badge>
                                    <Badge className={data?.risk_analysis?.drift_status === 'Stable' ? "text-green-400 border-green-400" : "text-yellow-400 border-yellow-400"}>
                                        📉 {data?.risk_analysis?.drift_status === 'Stable' ? 'No Drift Detected' : 'Drift Detected'}
                                    </Badge>
                                </div>
                            </div>
                            <div className="space-y-3">
                                <div>
                                    <div className="flex justify-between text-sm mb-1">
                                        <span className="text-foreground/70">Confidence Score</span>
                                        <span className="font-semibold text-teal-400">{((data?.confidence || 0) * 100).toFixed(0)}% (Feasibility Verified)</span>
                                    </div>
                                    <ProgressBar value={(data?.confidence || 0) * 100} color="blue" size="md" />
                                </div>
                                <div className="bg-navy-800/50 p-3 rounded-md border border-navy-700">
                                    <p className="text-xs font-semibold text-foreground/80 mb-1">AI EXPLANATION</p>
                                    <p className="text-xs text-foreground/60">
                                        {data?.explanation || "Analyzing sensor data..."}
                                    </p>
                                </div>
                            </div>
                        </CardContent>
                    </Card>

                    {/* Landslide Risk Model */}
                    <Card>
                        <CardHeader>
                            <div className="flex items-center gap-3 mb-4">
                                <div className="w-12 h-12 bg-orange-500/10 rounded-lg flex items-center justify-center">
                                    <span className="text-2xl">⚠️</span>
                                </div>
                                <div>
                                    <CardTitle className="text-sm">Landslide Risk</CardTitle>
                                    <p className="text-xs text-foreground/60">
                                        {riskSnapshot?.landslide?.location || "Geospatial • Real-time"}
                                    </p>
                                </div>
                            </div>
                        </CardHeader>
                        <CardContent>
                            <div className="mb-4">
                                <div className="flex items-baseline gap-2">
                                    <span className="text-6xl font-bold text-foreground">
                                        {riskSnapshot?.landslide?.risk_score || 0}
                                    </span>
                                    <span className="text-2xl text-foreground/60">%</span>
                                    <Badge
                                        variant={riskSnapshot?.landslide?.status === 'Critical' ? 'critical' : riskSnapshot?.landslide?.status === 'Warning' ? 'warning' : 'success'}
                                        size="sm"
                                    >
                                        {riskSnapshot?.landslide?.status || "ANALYZING"}
                                    </Badge>
                                </div>
                            </div>
                            <div className="space-y-3">
                                <div>
                                    <div className="flex justify-between text-sm mb-1">
                                        <span className="text-foreground/70">Confidence Score</span>
                                        <span className="font-semibold">{riskSnapshot?.landslide?.confidence || 0}% Precision</span>
                                    </div>
                                    <ProgressBar value={riskSnapshot?.landslide?.confidence || 0} color="cyan" size="md" />
                                </div>
                                <p className="text-xs text-foreground/60 pt-2 border-t border-navy-700/50">
                                    {riskSnapshot?.landslide?.factors || "Analyzing soil saturation levels..."}
                                </p>
                            </div>
                        </CardContent>
                    </Card>

                    {/* Ensemble Decision (Consensus Panel) */}
                    <ConsensusPanel consensus={riskSnapshot?.consensus} />
                </div>

                {/* System Stats Row */}
                <SystemStats
                    satellites={systemStats.satellites}
                    sensors={systemStats.sensors}
                    latency={systemStats.latency}
                    teams={systemStats.teams}
                />

                {/* Recent Inference Activity */}
                <Card>
                    <CardHeader>
                        <div className="flex items-center justify-between">
                            <div className="flex items-center gap-2">
                                <div className="w-2 h-2 bg-cyan-500 rounded-full animate-pulse"></div>
                                <CardTitle>Recent Inference Activity</CardTitle>
                            </div>
                            <Button variant="ghost" size="sm">View All</Button>
                        </div>
                    </CardHeader>
                    <CardContent>
                        <div className="overflow-x-auto">
                            <table className="w-full">
                                <thead>
                                    <tr className="border-b border-navy-700/50">
                                        <th className="text-left text-xs font-semibold text-foreground/70 pb-3 pr-4">TIMESTAMP</th>
                                        <th className="text-left text-xs font-semibold text-foreground/70 pb-3 pr-4">SOURCE</th>
                                        <th className="text-left text-xs font-semibold text-foreground/70 pb-3 pr-4">EVENT</th>
                                        <th className="text-left text-xs font-semibold text-foreground/70 pb-3">STATUS</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {activities.map((activity, index) => (
                                        <tr key={index} className="border-b border-navy-700/30">
                                            <td className="py-3 pr-4 text-sm text-foreground/60">{activity.time}</td>
                                            <td className="py-3 pr-4 text-sm text-foreground">{activity.source}</td>
                                            <td className="py-3 pr-4 text-sm text-foreground">{activity.event}</td>
                                            <td className="py-3">
                                                <Badge
                                                    variant={activity.status === 'Completed' ? 'success' : 'warning'}
                                                    size="sm"
                                                >
                                                    {activity.status}
                                                </Badge>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    </CardContent>
                </Card>

                {/* Sector 7 Live View */}
                <Card className="h-[300px]">
                    <CardHeader>
                        <div className="flex items-center justify-between">
                            <div className="flex items-center gap-2">
                                <MapPin className="w-5 h-5 text-red-500" />
                                <CardTitle>Sector 7 Live View</CardTitle>
                                <div className="w-2 h-2 bg-red-500 rounded-full animate-pulse"></div>
                            </div>
                            <Button variant="ghost" size="sm">
                                <span className="text-blue-500">📍 Expand Map</span>
                            </Button>
                        </div>
                    </CardHeader>
                    <CardContent className="h-full">
                        <div className="w-full h-full bg-navy-950 rounded-lg flex items-center justify-center relative">
                            <p className="text-foreground/40 text-sm">LAT: 34.4822°N / LON: 114.247°W</p>
                            <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2">
                                <div className="w-16 h-16 bg-red-500/20 rounded-full flex items-center justify-center">
                                    <AlertTriangle className="w-8 h-8 text-red-500" />
                                </div>
                            </div>
                        </div>
                    </CardContent>
                </Card>
            </div>
        </DashboardLayout>
    );
}
