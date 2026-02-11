'use client';

import { useState, useEffect } from 'react';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { Header } from '@/components/layout/Header';
import { MetricCard } from '@/components/dashboard/MetricCard';
import { AlertsPanel } from '@/components/dashboard/AlertsPanel';
import { MapView } from '@/components/dashboard/MapView';
import { ResourceDeploymentPanel } from '@/components/dashboard/ResourceDeploymentPanel';
import { RainfallTrendChart } from '@/components/charts/RainfallTrendChart';
import { AlertTriangle, Activity, CloudRain, Loader2 } from 'lucide-react';
import { DisasterBot } from '@/components/chat/DisasterBot';
import { api } from '@/lib/api';
import {
    AlertResponse,
    ResourceResponse,
    SystemHealthResponse,
    FloodRiskResponse,
    RainfallIntensityResponse,
    RainfallTrendData
} from '@/types/api';

import { socket } from '@/lib/socket';

export default function DashboardPage() {
    const [alerts, setAlerts] = useState<AlertResponse[]>([]);
    const [resources, setResources] = useState<ResourceResponse[]>([]);
    const [health, setHealth] = useState<SystemHealthResponse | null>(null);
    const [floodRisk, setFloodRisk] = useState<FloodRiskResponse | null>(null);
    const [rainfall, setRainfall] = useState<RainfallIntensityResponse | null>(null);
    const [rainfallTrend, setRainfallTrend] = useState<RainfallTrendData[]>([]);
    const [isLoading, setIsLoading] = useState(true);

    useEffect(() => {
        const fetchData = async () => {
            try {
                setIsLoading(true);
                const [
                    alertsData,
                    resourcesData,
                    healthData,
                    floodData,
                    rainfallData,
                    trendData
                ] = await Promise.all([
                    api.getAlerts(),
                    api.getResources(),
                    api.getSystemHealth(),
                    api.getFloodRisk(),
                    api.getRainfallIntensity(),
                    api.getRainfallTrend()
                ]);

                setAlerts(alertsData.alerts);
                setResources(resourcesData.resources);
                setHealth(healthData);
                setFloodRisk(floodData);
                setRainfall(rainfallData);
                setRainfallTrend(trendData.data);
            } catch (error) {
                console.error('Error fetching dashboard data:', error);
            } finally {
                setIsLoading(false);
            }
        };

        fetchData();
        // const interval = setInterval(fetchData, 30000); // Polling replaced by sockets

        // Socket Listeners
        socket.on('connect', () => {
            console.log('✅ Connected to WebSocket');
        });

        socket.on('dashboard:rainfall', (data: any) => {
            setRainfall((prev) => prev ? { ...prev, ...data } : data);

            // Also update trend
            setRainfallTrend((prev) => {
                const newData = [...prev, { time: data.timestamp, rainfall: data.current }];
                if (newData.length > 24) newData.shift(); // Keep last 24 points
                return newData;
            });
        });

        socket.on('dashboard:health', (data: any) => {
            setHealth((prev) => prev ? { ...prev, latency: data.latency, sensors: { ...prev.sensors, active: data.activeSensors } } : null);
        });

        socket.on('alerts:new', (newAlert: any) => {
            setAlerts((prev) => [newAlert, ...prev].slice(0, 10)); // Keep latest 10
        });

        socket.on('resources:update', (data: any) => {
            setResources((prev) => prev.map(r => {
                const update = data.find((u: any) => u.name === r.name);
                return update ? { ...r, deployed: update.active, total: update.total, utilization: ((update.active / update.total) * 100).toFixed(0) } : r;
            }));
        });

        return () => {
            // clearInterval(interval);
            socket.off('connect');
            socket.off('dashboard:rainfall');
            socket.off('dashboard:health');
            socket.off('alerts:new');
            socket.off('resources:update');
        };
    }, []);

    if (isLoading && !health) {
        return (
            <DashboardLayout>
                <div className="h-[calc(100vh-80px)] flex items-center justify-center">
                    <div className="flex flex-col items-center gap-4">
                        <Loader2 className="w-10 h-10 text-indigo-500 animate-spin" />
                        <p className="text-foreground/40 font-medium animate-pulse uppercase tracking-[0.2em] text-[10px]">Synchronizing Terminal Data...</p>
                    </div>
                </div>
            </DashboardLayout>
        );
    }

    return (
        <DashboardLayout>
            <Header
                title="Tehri Garhwal Situational Awareness"
                subtitle={`🔵 Live Update: ${new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })} IST`}
                notificationCount={alerts.filter(a => a.severity === 'CRITICAL').length}
            />

            <div className="p-8 space-y-6">
                {/* Top Metrics Row */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                    <MetricCard
                        title="Critical Locations"
                        value={floodRisk?.criticalLocations || 0}
                        subtitle="Impact Zones in Tehri District"
                        icon={<AlertTriangle className="w-5 h-5" />}
                        badge={{
                            text: `${floodRisk?.level || 'LOW'} RISK`,
                            variant: floodRisk?.level === 'HIGH' ? 'critical' : 'info'
                        }}
                        color="red"
                    />

                    <MetricCard
                        title="System Status"
                        value={health?.monitoring || 'Active'}
                        subtitle={`Latency: ${health?.latency || '0ms'} • ${health?.sensors.active}/${health?.sensors.total} Sensors`}
                        icon={<Activity className="w-5 h-5" />}
                        badge={{ text: 'AI MONITOR', variant: 'success' }}
                        color="green"
                    />

                    <MetricCard
                        title="Rainfall Intensity"
                        value={rainfall?.current || 0}
                        unit="mm/hr"
                        subtitle={rainfall?.increase || 'Stable'}
                        icon={<CloudRain className="w-5 h-5" />}
                        badge={{
                            text: rainfall?.status || 'Normal',
                            variant: rainfall?.anomaly ? 'critical' : 'info'
                        }}
                        color="cyan"
                    />
                </div>

                {/* Map and Alerts Row */}
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                    <div className="lg:col-span-2">
                        <MapView />
                    </div>
                    <div>
                        <AlertsPanel alerts={alerts.map(a => ({
                            id: a.id,
                            level: a.severity,
                            title: a.title,
                            description: a.description,
                            location: a.location,
                            timestamp: a.timestamp
                        }))} />
                    </div>
                </div>

                {/* Resource Deployment and Rainfall Trend */}
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                    <ResourceDeploymentPanel resources={resources.map(r => ({
                        name: r.name,
                        active: r.deployed,
                        total: r.total,
                        utilization: parseInt(r.utilization) || 0
                    }))} />
                    <RainfallTrendChart data={rainfallTrend.map(d => ({
                        time: new Date(d.time).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
                        intensity: parseFloat(d.rainfall)
                    }))} />
                </div>
            </div>
            <DisasterBot />
        </DashboardLayout >
    );
}
