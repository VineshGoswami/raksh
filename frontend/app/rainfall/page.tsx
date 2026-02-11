'use client';

import { useState, useEffect } from 'react';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { Header } from '@/components/layout/Header';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { MetricCard } from '@/components/dashboard/MetricCard';
import { CloudRain, TrendingUp, AlertTriangle, Loader2, Activity } from 'lucide-react';
import { LineChart, Line, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { api } from '@/lib/api';
import { RainfallIntensityResponse, RainfallTrendData } from '@/types/api';

export default function RainfallPage() {
    const [intensity, setIntensity] = useState<RainfallIntensityResponse | null>(null);
    const [trend, setTrend] = useState<RainfallTrendData[]>([]);
    const [isLoading, setIsLoading] = useState(true);

    useEffect(() => {
        const fetchRainfallData = async () => {
            try {
                const [intensityData, trendData] = await Promise.all([
                    api.getRainfallIntensity(),
                    api.getRainfallTrend()
                ]);
                setIntensity(intensityData);
                setTrend(trendData.data);
            } catch (error) {
                console.error('Error fetching rainfall data:', error);
            } finally {
                setIsLoading(false);
            }
        };
        fetchRainfallData();
    }, []);

    const intensityValue = parseFloat(intensity?.current || '0');
    const strokeDash = (intensityValue / 100) * 502.4;

    if (isLoading) {
        return (
            <DashboardLayout>
                <div className="h-[calc(100vh-80px)] flex items-center justify-center">
                    <Loader2 className="w-10 h-10 text-indigo-500 animate-spin" />
                </div>
            </DashboardLayout>
        );
    }

    const chartData = trend.map(d => ({
        time: new Date(d.time).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        intensity: parseFloat(d.rainfall),
        warning: 40,
        critical: 60
    }));

    return (
        <DashboardLayout>
            <Header
                title="Rainfall Monitoring - Tehri District"
                subtitle="Real-time precipitation data and predictive analytics"
                showNotifications={false}
            />

            <div className="p-8 space-y-6">
                {/* Top Metrics */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                    <MetricCard
                        title="Current Intensity"
                        value={intensity?.current || 0}
                        unit="mm/hr"
                        icon={<CloudRain className="w-5 h-5" />}
                        subtitle={intensity?.increase || 'Stable'}
                        color="blue"
                    />

                    <MetricCard
                        title="Average Rainfall"
                        value={15}
                        unit="mm"
                        icon={<TrendingUp className="w-5 h-5" />}
                        subtitle="24h Rolling Average"
                        color="cyan"
                    />

                    <MetricCard
                        title="Predicted Accumulation"
                        value={85}
                        unit="mm"
                        icon={<AlertTriangle className="w-5 h-5" />}
                        badge={{
                            text: intensity?.anomaly ? 'CRITICAL' : 'INFO',
                            variant: intensity?.anomaly ? 'critical' : 'info'
                        }}
                        subtitle="6h Predictive Window"
                        color="red"
                    />
                </div>

                {/* Charts Row */}
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                    {/* Intensity vs. Thresholds */}
                    <Card>
                        <CardHeader>
                            <CardTitle>Intensity vs. Thresholds</CardTitle>
                            <p className="text-sm text-foreground/40 mt-1 uppercase tracking-widest text-[10px] font-bold">Real-time sensor telemetry cycle</p>
                            <div className="flex gap-4 mt-4">
                                <div className="flex items-center gap-2">
                                    <div className="w-2.5 h-2.5 bg-indigo-500 rounded-full shadow-[0_0_8px_rgba(99,102,241,0.4)]"></div>
                                    <span className="text-[10px] font-bold text-foreground/60 uppercase">Actual</span>
                                </div>
                                <div className="flex items-center gap-2">
                                    <div className="w-2.5 h-2.5 bg-amber-500 rounded-full shadow-[0_0_8px_rgba(251,191,36,0.4)]"></div>
                                    <span className="text-[10px] font-bold text-foreground/60 uppercase">Warning</span>
                                </div>
                                <div className="flex items-center gap-2">
                                    <div className="w-2.5 h-2.5 bg-rose-500 rounded-full shadow-[0_0_8px_rgba(244,63,94,0.4)]"></div>
                                    <span className="text-[10px] font-bold text-foreground/60 uppercase">Critical</span>
                                </div>
                            </div>
                        </CardHeader>
                        <CardContent>
                            <div className="h-[250px] w-full mt-4">
                                <ResponsiveContainer width="100%" height="100%">
                                    <LineChart data={chartData}>
                                        <CartesianGrid strokeDasharray="3 3" stroke="#1e2145" vertical={false} />
                                        <XAxis dataKey="time" stroke="#475569" axisLine={false} tickLine={false} style={{ fontSize: '10px' }} />
                                        <YAxis stroke="#475569" axisLine={false} tickLine={false} style={{ fontSize: '10px' }} />
                                        <Tooltip
                                            contentStyle={{
                                                backgroundColor: 'rgba(8, 10, 26, 0.9)',
                                                border: '1px solid rgba(139, 92, 246, 0.2)',
                                                borderRadius: '8px',
                                                color: '#f8fafc',
                                                backdropFilter: 'blur(8px)'
                                            }}
                                        />
                                        <Line type="monotone" dataKey="intensity" stroke="#8b5cf6" strokeWidth={3} dot={{ fill: '#8b5cf6', r: 4, strokeWidth: 0 }} />
                                        <Line type="monotone" dataKey="warning" stroke="#fbbf24" strokeWidth={2} strokeDasharray="5 5" dot={false} />
                                        <Line type="monotone" dataKey="critical" stroke="#f43f5e" strokeWidth={2} strokeDasharray="5 5" dot={false} />
                                    </LineChart>
                                </ResponsiveContainer>
                            </div>
                        </CardContent>
                    </Card>

                    {/* Cumulative Rainfall */}
                    <Card>
                        <CardHeader>
                            <CardTitle>Threshold Integrity</CardTitle>
                            <p className="text-sm text-foreground/40 mt-1">
                                <Badge variant={intensity?.anomaly ? 'critical' : 'success'} size="sm">
                                    {intensity?.status || 'Searching...'}
                                </Badge>
                            </p>
                        </CardHeader>
                        <CardContent>
                            <div className="flex items-center justify-center h-[250px]">
                                <div className="relative w-48 h-48">
                                    <svg className="transform -rotate-90 w-48 h-48">
                                        <circle
                                            cx="96"
                                            cy="96"
                                            r="80"
                                            stroke="#1e2145"
                                            strokeWidth="12"
                                            fill="none"
                                        />
                                        <circle
                                            cx="96"
                                            cy="96"
                                            r="80"
                                            stroke="#8b5cf6"
                                            strokeWidth="12"
                                            fill="none"
                                            strokeDasharray={`${strokeDash} 502.4`}
                                            strokeLinecap="round"
                                            className="drop-shadow-[0_0_8px_rgba(139,92,246,0.6)]"
                                        />
                                    </svg>
                                    <div className="absolute inset-0 flex flex-col items-center justify-center">
                                        <span className="text-4xl font-bold text-foreground tabular-nums">{intensity?.current || 0}</span>
                                        <span className="text-[10px] font-bold text-foreground/40 uppercase tracking-widest">mm/hr</span>
                                        <span className="text-[10px] text-indigo-400 font-bold mt-1">Live Intensity</span>
                                    </div>
                                </div>
                            </div>
                        </CardContent>
                    </Card>
                </div>

                {/* Regional Stats */}
                <Card>
                    <CardHeader>
                        <CardTitle>Regional Sensor Aggregation</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            {/* Sensor Grid */}
                            <div className="grid grid-cols-2 gap-3">
                                {intensity?.sensors?.map((sensor, idx) => (
                                    <div key={idx} className="bg-navy-900/50 p-3 rounded-lg border border-navy-700/50 flex flex-col justify-between relative overflow-hidden group hover:border-indigo-500/30 transition-colors">
                                        <div className="absolute top-0 right-0 p-1 opacity-50 group-hover:opacity-100">
                                            <Activity className="w-3 h-3 text-indigo-400" />
                                        </div>
                                        <div>
                                            <div className="flex justify-between items-start mb-1">
                                                <span className="text-[10px] text-foreground/40 font-mono">{sensor.id}</span>
                                                <Badge variant={sensor.status === 'Critical' ? 'critical' : sensor.status === 'Warning' ? 'warning' : 'success'} className="text-[10px] px-1 h-4">
                                                    {sensor.status}
                                                </Badge>
                                            </div>
                                            <p className="text-xs font-medium text-foreground/80 truncate">{sensor.location}</p>
                                        </div>
                                        <div className="mt-2 flex items-baseline gap-1">
                                            <span className="text-lg font-bold text-foreground">{sensor.value}</span>
                                            <span className="text-[10px] text-foreground/50">mm/hr</span>
                                        </div>
                                        <div className="w-full bg-navy-800 h-1 rounded-full mt-2 overflow-hidden">
                                            <div
                                                className={`h-full rounded-full ${sensor.status === 'Critical' ? 'bg-red-500' : sensor.status === 'Warning' ? 'bg-amber-500' : 'bg-emerald-500'}`}
                                                style={{ width: `${Math.min(100, (parseFloat(sensor.value) / 50) * 100)}%` }}
                                            ></div>
                                        </div>
                                    </div>
                                )) || (
                                        <div className="col-span-2 text-center text-foreground/40 py-8 text-sm">
                                            Initializing sensor grid...
                                        </div>
                                    )}
                            </div>

                            {/* Live Telemetry Log */}
                            <div className="bg-black/20 rounded-lg p-4 border border-navy-800/50 font-mono text-xs overflow-hidden relative">
                                <div className="absolute top-0 left-0 w-full h-8 bg-gradient-to-b from-navy-950 to-transparent pointer-events-none"></div>
                                <div className="absolute bottom-0 left-0 w-full h-8 bg-gradient-to-t from-navy-950 to-transparent pointer-events-none"></div>
                                <div className="space-y-2 h-[180px] overflow-y-auto custom-scrollbar">
                                    <div className="text-emerald-400/80 mb-2">[SYSTEM_ACTIVE] Polling interval: 5000ms</div>
                                    {intensity?.sensors?.map((s, i) => (
                                        <div key={i} className="flex gap-2 opacity-70 hover:opacity-100 transition-opacity">
                                            <span className="text-indigo-400">[{new Date().toLocaleTimeString([], { hour12: false })}]</span>
                                            <span className="text-foreground/70">RX &lt;&lt; {s.id}</span>
                                            <span className="text-cyan-400">VAL:{s.value}</span>
                                            <span className={s.status === 'Active' ? 'text-emerald-500' : 'text-amber-500'}>STS:{s.status.toUpperCase()}</span>
                                        </div>
                                    ))}
                                    <div className="flex gap-2 opacity-50">
                                        <span className="text-indigo-400">[{new Date(Date.now() - 2000).toLocaleTimeString([], { hour12: false })}]</span>
                                        <span className="text-foreground/70">SYNC &lt;&lt; MASTER_NODE_01</span>
                                        <span className="text-emerald-500">OK</span>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </CardContent>
                </Card>

                {/* Hourly Trend (Condensed) */}
                <Card>
                    <CardHeader>
                        <div className="flex items-center justify-between">
                            <div>
                                <CardTitle>Historical Precipitation Trend</CardTitle>
                                <p className="text-sm text-foreground/40 mt-1 uppercase tracking-widest text-[10px] font-bold">Aggregated volumetric sensor data</p>
                            </div>
                            <Button variant="secondary" size="sm">
                                📥 Export RAW
                            </Button>
                        </div>
                    </CardHeader>
                    <CardContent>
                        <div className="h-[200px] w-full mt-4">
                            <ResponsiveContainer width="100%" height="100%">
                                <BarChart data={chartData}>
                                    <CartesianGrid strokeDasharray="3 3" stroke="#1e2145" vertical={false} />
                                    <XAxis dataKey="time" stroke="#475569" axisLine={false} tickLine={false} style={{ fontSize: '10px' }} />
                                    <YAxis stroke="#475569" axisLine={false} tickLine={false} style={{ fontSize: '10px' }} />
                                    <Tooltip
                                        contentStyle={{
                                            backgroundColor: 'rgba(8, 10, 26, 0.9)',
                                            border: '1px solid rgba(139, 92, 246, 0.2)',
                                            borderRadius: '8px',
                                            color: '#f8fafc',
                                            backdropFilter: 'blur(8px)'
                                        }}
                                    />
                                    <Bar dataKey="intensity" fill="#6366f1" radius={[4, 4, 0, 0]} />
                                </BarChart>
                            </ResponsiveContainer>
                        </div>
                    </CardContent>
                </Card>
            </div>
        </DashboardLayout>
    );
}

