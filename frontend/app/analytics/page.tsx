'use client';

import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { AlertTriangle, AlertCircle, TrendingUp } from 'lucide-react';
import { AreaChart, Area, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';

const intensityData = [
    { time: '09:00', intensity: 12 },
    { time: '12:00', intensity: 25 },
    { time: '15:00', intensity: 42 },
    { time: '18:00', intensity: 52 },
    { time: '21:00', intensity: 48 },
    { time: '23:00', intensity: 45 },
];

const hourlyData = [
    { hour: '09:00', volume: 8 },
    { hour: '12:00', volume: 15 },
    { hour: '15:00', volume: 25 },
    { hour: '18:00', volume: 32 },
    { hour: '21:00', volume: 28 },
    { hour: '23:00', volume: 22 },
];

const alerts = [
    { type: 'Flash Flood Warning', zone: 'Zone A, B', severity: 'critical', description: 'Water levels rising rapid rise in water levels.' },
    { type: 'Heavy Rainfall Watch', zone: 'Metro Area', severity: 'warning', description: 'Precipitation expected' },
];

export default function AnalyticsPage() {
    return (
        <DashboardLayout>
            <div className="flex h-screen">
                {/* Map Section */}
                <div className="flex-1 relative bg-navy-950">
                    {/* Header */}
                    <div className="absolute top-0 left-0 right-0 bg-navy-900/90 backdrop-blur-sm border-b border-navy-700/50 p-4 z-10">
                        <div className="flex items-center justify-between">
                            <div>
                                <h1 className="text-xl font-bold text-foreground">Rainfall Intelligence</h1>
                                <p className="text-sm text-foreground/60">Monitoring precipitation trends for Greater Metro Area.</p>
                            </div>
                            <div className="flex items-center gap-3">
                                <Badge variant="success" size="sm">Dashboard</Badge>
                                <Badge variant="info" size="sm">Alerts 3</Badge>
                                <Badge variant="default" size="sm">Settings</Badge>
                                <div className="w-10 h-10 bg-navy-700 rounded-full flex items-center justify-center">
                                    <span className="text-sm">👤</span>
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Map Placeholder */}
                    <div className="w-full h-full flex items-center justify-center pt-20">
                        <div className="text-center">
                            <div className="w-32 h-32 bg-blue-500/10 rounded-full flex items-center justify-center mx-auto mb-4">
                                <span className="text-5xl">🗺️</span>
                            </div>
                            <p className="text-foreground/60 text-lg font-semibold">Live Radar Map</p>
                            <p className="text-foreground/40 text-sm mt-2">Rainfall overlay visualization</p>
                        </div>
                    </div>

                    {/* Map Controls */}
                    <div className="absolute top-24 left-4 space-y-2">
                        <button className="w-10 h-10 bg-navy-800/90 backdrop-blur-sm hover:bg-navy-700 rounded-lg flex items-center justify-center text-foreground transition-colors">
                            +
                        </button>
                        <button className="w-10 h-10 bg-navy-800/90 backdrop-blur-sm hover:bg-navy-700 rounded-lg flex items-center justify-center text-foreground transition-colors">
                            −
                        </button>
                        <button className="w-10 h-10 bg-navy-800/90 backdrop-blur-sm hover:bg-navy-700 rounded-lg flex items-center justify-center text-foreground transition-colors">
                            📍
                        </button>
                    </div>

                    {/* Live Radar Toggle */}
                    <div className="absolute top-24 right-4">
                        <button className="px-4 py-2 bg-green-500/20 border border-green-500/50 rounded-lg flex items-center gap-2 text-green-500 font-medium">
                            <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></div>
                            Live Radar
                        </button>
                    </div>

                    {/* Precipitation Legend */}
                    <div className="absolute bottom-4 left-4 bg-navy-800/90 backdrop-blur-sm rounded-lg p-3">
                        <h4 className="text-xs font-semibold text-foreground mb-2">PRECIPITATION (MM/H)</h4>
                        <div className="flex items-center gap-2">
                            <div className="w-16 h-3 bg-gradient-to-r from-blue-300 via-blue-500 to-purple-600 rounded"></div>
                            <div className="flex justify-between text-xs text-foreground/70 w-full">
                                <span>0</span>
                                <span>25</span>
                                <span>50</span>
                                <span>100+</span>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Right Panel */}
                <div className="w-[400px] bg-navy-900 border-l border-navy-700/50 overflow-y-auto">
                    <div className="p-6 space-y-6">
                        {/* Time Filters */}
                        <div className="flex gap-2">
                            <button className="flex-1 px-3 py-2 bg-blue-600 text-white rounded-lg text-sm font-medium">24h</button>
                            <button className="flex-1 px-3 py-2 bg-navy-800 text-foreground/70 hover:bg-navy-700 rounded-lg text-sm font-medium">7d</button>
                            <button className="flex-1 px-3 py-2 bg-navy-800 text-foreground/70 hover:bg-navy-700 rounded-lg text-sm font-medium">30d</button>
                        </div>

                        {/* Current Metrics */}
                        <div className="grid grid-cols-2 gap-4">
                            <div className="bg-navy-800 rounded-lg p-4">
                                <div className="flex items-center gap-2 mb-2">
                                    <TrendingUp className="w-4 h-4 text-red-500" />
                                    <span className="text-xs text-foreground/60">Current Intensity</span>
                                </div>
                                <div className="flex items-baseline gap-1">
                                    <span className="text-3xl font-bold text-foreground">45</span>
                                    <span className="text-sm text-foreground/60">mm/hr</span>
                                </div>
                                <div className="flex items-center gap-1 mt-1">
                                    <span className="text-xs text-red-500">+12%</span>
                                </div>
                            </div>

                            <div className="bg-navy-800 rounded-lg p-4">
                                <div className="flex items-center gap-2 mb-2">
                                    <span className="text-xs text-foreground/60">24h Total</span>
                                </div>
                                <div className="flex items-baseline gap-1">
                                    <span className="text-3xl font-bold text-foreground">128</span>
                                    <span className="text-sm text-foreground/60">mm</span>
                                </div>
                                <div className="flex items-center gap-1 mt-1">
                                    <Badge variant="success" size="sm">→ Stable</Badge>
                                </div>
                            </div>
                        </div>

                        {/* Rainfall Intensity Chart */}
                        <Card>
                            <CardHeader>
                                <CardTitle className="text-sm">Rainfall Intensity (mm/hr)</CardTitle>
                                <p className="text-xs text-foreground/60">Last 24 Hours</p>
                            </CardHeader>
                            <CardContent>
                                <ResponsiveContainer width="100%" height={150}>
                                    <AreaChart data={intensityData}>
                                        <defs>
                                            <linearGradient id="analyticsGradient" x1="0" y1="0" x2="0" y2="1">
                                                <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.4} />
                                                <stop offset="95%" stopColor="#3b82f6" stopOpacity={0} />
                                            </linearGradient>
                                        </defs>
                                        <CartesianGrid strokeDasharray="3 3" stroke="#2a2f4a" />
                                        <XAxis dataKey="time" stroke="#6b7280" style={{ fontSize: '10px' }} />
                                        <YAxis stroke="#6b7280" style={{ fontSize: '10px' }} />
                                        <Tooltip
                                            contentStyle={{
                                                backgroundColor: '#1a1f3a',
                                                border: '1px solid #2a2f4a',
                                                borderRadius: '8px',
                                                color: '#f8fafc',
                                                fontSize: '12px'
                                            }}
                                        />
                                        <Area
                                            type="monotone"
                                            dataKey="intensity"
                                            stroke="#3b82f6"
                                            strokeWidth={2}
                                            fill="url(#analyticsGradient)"
                                        />
                                    </AreaChart>
                                </ResponsiveContainer>
                                <div className="mt-2 flex items-center justify-end gap-2">
                                    <div className="px-2 py-1 bg-blue-500/10 rounded text-xs text-blue-500 font-medium">
                                        52mm/hr
                                    </div>
                                </div>
                            </CardContent>
                        </Card>

                        {/* Hourly Accumulation */}
                        <Card>
                            <CardHeader>
                                <CardTitle className="text-sm">Hourly Accumulation</CardTitle>
                                <p className="text-xs text-foreground/60">Volume in mm</p>
                            </CardHeader>
                            <CardContent>
                                <ResponsiveContainer width="100%" height={120}>
                                    <BarChart data={hourlyData}>
                                        <CartesianGrid strokeDasharray="3 3" stroke="#2a2f4a" />
                                        <XAxis dataKey="hour" stroke="#6b7280" style={{ fontSize: '10px' }} />
                                        <YAxis stroke="#6b7280" style={{ fontSize: '10px' }} />
                                        <Tooltip
                                            contentStyle={{
                                                backgroundColor: '#1a1f3a',
                                                border: '1px solid #2a2f4a',
                                                borderRadius: '8px',
                                                color: '#f8fafc',
                                                fontSize: '12px'
                                            }}
                                        />
                                        <Bar dataKey="volume" fill="#3b82f6" radius={[4, 4, 0, 0]} />
                                    </BarChart>
                                </ResponsiveContainer>
                            </CardContent>
                        </Card>

                        {/* Active Alerts */}
                        <Card>
                            <CardHeader>
                                <div className="flex items-center justify-between">
                                    <CardTitle className="text-sm">Active Alerts</CardTitle>
                                    <button className="text-xs text-blue-500 hover:text-blue-400">View All</button>
                                </div>
                            </CardHeader>
                            <CardContent>
                                <div className="space-y-3">
                                    {alerts.map((alert, index) => (
                                        <div key={index} className="flex gap-3 p-3 rounded-lg bg-navy-950/50 border border-navy-700/30">
                                            <div className={alert.severity === 'critical' ? 'text-red-500' : 'text-orange-500'}>
                                                {alert.severity === 'critical' ? (
                                                    <AlertTriangle className="w-5 h-5" />
                                                ) : (
                                                    <AlertCircle className="w-5 h-5" />
                                                )}
                                            </div>
                                            <div className="flex-1">
                                                <h4 className="text-sm font-semibold text-foreground mb-1">{alert.type}</h4>
                                                <p className="text-xs text-foreground/60 mb-2">{alert.zone}</p>
                                                <p className="text-xs text-foreground/50">{alert.description}</p>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            </CardContent>
                        </Card>

                        {/* Export Button */}
                        <Button variant="primary" className="w-full">
                            📥 Export Report
                        </Button>

                        {/* Last Updated */}
                        <p className="text-xs text-center text-foreground/40">
                            Last updated: Oct 24, 14:32:05
                        </p>
                    </div>
                </div>
            </div>
        </DashboardLayout>
    );
}
