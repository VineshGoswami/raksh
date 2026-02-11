'use client';

import { useEffect, useState } from 'react';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { Header } from '@/components/layout/Header';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { SystemStats } from '@/components/ai-intelligence/SystemStats';
import { EngineStatusCard } from '@/components/ai-intelligence/EngineStatusCard';
import { ResourceDeploymentPanel } from '@/components/dashboard/ResourceDeploymentPanel';
import { InteractiveMap } from '@/components/map/InteractiveMap';
import { AlertTriangle, MapPin, Activity, Shield } from 'lucide-react';

export default function SystemOverviewPage() {
    const [engineStatus, setEngineStatus] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);

    // Mock Resource Data (Simulated for Operations View)
    const resources = [
        { name: 'NDRF Teams', active: 8, total: 12, utilization: 85 },
        { name: 'Drone Squadrons', active: 4, total: 6, utilization: 60 },
        { name: 'Medical Units', active: 15, total: 20, utilization: 45 },
        { name: 'Relief Boats', active: 22, total: 30, utilization: 72 },
        { name: 'Supplies (Tons)', active: 450, total: 500, utilization: 92 }
    ];

    // Mock Operational Activities
    const activities = [
        { time: '14:05:12', source: 'Command HQ', event: 'Deployment order #8821 dispatched to Sector 4' },
        { time: '14:04:30', source: 'Drone-7', event: 'Aerial survey completed. Path obstruction cleared.' },
        { time: '14:02:15', source: 'Ground Team Alpha', event: 'Evacuation of Village Koti underway.' },
        { time: '13:58:45', source: 'Logistics', event: 'Medical supplies arrived at Base Camp 2.' },
    ];

    useEffect(() => {
        const fetchData = async () => {
            try {
                // Fetch Engine Status
                const engineRes = await fetch('http://localhost:5000/api/dashboard/engines/status');
                if (engineRes.ok) setEngineStatus(await engineRes.json());
            } catch (error) {
                console.error("Error fetching operational data", error);
            } finally {
                setLoading(false);
            }
        };

        fetchData();
        const interval = setInterval(fetchData, 5000);
        return () => clearInterval(interval);
    }, []);

    const systemStats = {
        satellites: { online: 14, total: 16 },
        sensors: { active: 54, total: 60 },
        latency: 12,
        teams: 8
    };

    if (loading && engineStatus.length === 0) {
        return (
            <DashboardLayout>
                <div className="flex h-[calc(100vh-80px)] items-center justify-center flex-col gap-4">
                    <div className="w-12 h-12 border-4 border-emerald-500/30 border-t-emerald-500 rounded-full animate-spin"></div>
                    <p className="text-emerald-400 font-bold animate-pulse uppercase tracking-widest text-xs">Initializing Command Systems...</p>
                </div>
            </DashboardLayout>
        );
    }

    return (
        <DashboardLayout>
            <Header
                title="Operations Command Center"
                subtitle="Live situational awareness & resource orchestration."
                showNotifications={false}
            />

            <div className="p-8 space-y-6">
                {/* Top Row: System Health & Infrastructure */}
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                    {Array.isArray(engineStatus) && engineStatus.length > 0 ? engineStatus.map((engine, index) => (
                        <EngineStatusCard
                            key={index}
                            name={engine?.name || "Unknown"}
                            status={engine?.status || "Active"}
                            metrics={engine?.metrics || {}}
                            last_update={engine?.last_update || "Now"}
                        />
                    )) : (
                        // Fallback if no engine data
                        <>
                            <EngineStatusCard name="Comms Grid" status="Online" metrics={{ uptime: '99.9%' }} last_update="Just now" />
                            <EngineStatusCard name="Power Grid" status="Stable" metrics={{ load: '45%' }} last_update="Just now" />
                            <EngineStatusCard name="Logistics Chain" status="Active" metrics={{ efficiency: '92%' }} last_update="Just now" />
                            <EngineStatusCard name="Citizen App" status="Online" metrics={{ users: '12k' }} last_update="Just now" />
                        </>
                    )}
                </div>

                {/* Main Operations Area: Map & Resources */}
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 h-[500px]">
                    {/* Live Operations Map (2/3 width) */}
                    <Card className="lg:col-span-2 overflow-hidden border-emerald-500/20 bg-emerald-500/5 relative">
                        <div className="absolute top-4 left-4 z-10 bg-navy-900/90 backdrop-blur-md p-3 rounded-lg border border-white/10">
                            <div className="flex items-center gap-2 mb-2">
                                <div className="w-2 h-2 bg-emerald-500 rounded-full animate-pulse"></div>
                                <span className="text-xs font-bold text-emerald-400">LIVE OPERATIONS</span>
                            </div>
                            <div className="space-y-1">
                                <div className="flex items-center gap-2 text-[10px] text-foreground/80">
                                    <MapPin className="w-3 h-3 text-blue-400" />
                                    <span>4 Active Sorties</span>
                                </div>
                                <div className="flex items-center gap-2 text-[10px] text-foreground/80">
                                    <AlertTriangle className="w-3 h-3 text-orange-400" />
                                    <span>2 zones evacuated</span>
                                </div>
                            </div>
                        </div>
                        <InteractiveMap
                            center={[30.342, 78.476]} // Centered on Uttarakhand region
                            zoom={9}
                            showFloodLayer={true}
                            showLandslideLayer={false}
                        />
                    </Card>

                    {/* Operations Resource Panel (1/3 width) */}
                    <div className="h-full">
                        <ResourceDeploymentPanel resources={resources} />
                    </div>
                </div>

                {/* Bottom Row: Activities & Quick Stats */}
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                    {/* Live Operations Log */}
                    <Card className="lg:col-span-2">
                        <CardHeader>
                            <div className="flex items-center gap-2">
                                <Activity className="w-5 h-5 text-emerald-400" />
                                <CardTitle>Live Operations Log</CardTitle>
                            </div>
                        </CardHeader>
                        <CardContent>
                            <div className="space-y-4">
                                {activities.map((act, i) => (
                                    <div key={i} className="flex items-start gap-3 border-b border-white/5 pb-2 last:border-0 last:pb-0">
                                        <span className="text-xs font-mono text-emerald-500/80 min-w-[60px]">{act.time}</span>
                                        <div>
                                            <p className="text-sm font-medium text-foreground">{act.event}</p>
                                            <p className="text-xs text-foreground/50">Source: {act.source}</p>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </CardContent>
                    </Card>

                    {/* System Metrics */}
                    <SystemStats
                        satellites={systemStats.satellites}
                        sensors={systemStats.sensors}
                        latency={systemStats.latency}
                        teams={systemStats.teams}
                    />
                </div>
            </div>
        </DashboardLayout>
    );
}
