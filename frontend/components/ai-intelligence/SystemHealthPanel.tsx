// System Health Panel Component
// Real-time monitoring of system status and performance

'use client';

import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer } from 'recharts';
import { Activity, Server, Database, Zap, Clock, AlertTriangle } from 'lucide-react';
import { apiService } from '@/lib/api.service';
import type { SystemHealth, ServiceStatus } from '@/types/api.types';

const StatusBadge: React.FC<{ status: string }> = ({ status }) => {
    const styles = {
        healthy: 'bg-green-500/20 text-green-400 border-green-500',
        degraded: 'bg-yellow-500/20 text-yellow-400 border-yellow-500',
        down: 'bg-red-500/20 text-red-400 border-red-500',
        critical: 'bg-red-500/20 text-red-400 border-red-500',
        warning: 'bg-orange-500/20 text-orange-400 border-orange-500',
        normal: 'bg-green-500/20 text-green-400 border-green-500',
    };

    return (
        <span className={`px-2 py-1 rounded text-xs font-medium border ${styles[status as keyof typeof styles]}`}>
            {status.toUpperCase()}
        </span>
    );
};

export default function SystemHealthPanel() {
    const [health, setHealth] = useState<SystemHealth | null>(null);
    const [latencyHistory, setLatencyHistory] = useState<any[]>([]);

    useEffect(() => {
        const fetchHealth = async () => {
            try {
                const data = await apiService.getSystemHealth();
                setHealth(data);

                // Add to latency history
                setLatencyHistory(prev => [
                    ...prev.slice(-19),
                    { time: new Date().toLocaleTimeString(), latency: data.api_latency_ms }
                ]);
            } catch (err) {
                console.error('Error fetching system health:', err);
            }
        };

        fetchHealth();
        const interval = setInterval(fetchHealth, 10000); // Every 10 seconds
        return () => clearInterval(interval);
    }, []);

    if (!health) {
        return (
            <div className="bg-slate-800/50 rounded-lg p-6 h-64 flex items-center justify-center">
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500" />
            </div>
        );
    }

    return (
        <div className="space-y-6">
            <div className="flex items-center justify-between">
                <div>
                    <h2 className="text-2xl font-bold text-white flex items-center gap-2">
                        <Activity className="w-6 h-6" />
                        System Health
                    </h2>
                    <p className="text-slate-400 text-sm mt-1">Real-time monitoring</p>
                </div>
                <StatusBadge status={health.overall_status} />
            </div>

            {/* Key Metrics */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                <div className="bg-slate-800/50 border border-slate-700 rounded-lg p-4">
                    <div className="flex items-center gap-2 mb-2">
                        <Zap className="w-5 h-5 text-yellow-400" />
                        <span className="text-slate-400 text-sm">API Latency</span>
                    </div>
                    <div className="text-2xl font-bold text-white">{health.api_latency_ms}ms</div>
                </div>

                <div className="bg-slate-800/50 border border-slate-700 rounded-lg p-4">
                    <div className="flex items-center gap-2 mb-2">
                        <Server className="w-5 h-5 text-green-400" />
                        <span className="text-slate-400 text-sm">Active Services</span>
                    </div>
                    <div className="text-2xl font-bold text-white">
                        {health.active_services.filter((s: ServiceStatus) => s.status === 'healthy').length}/
                        {health.active_services.length}
                    </div>
                </div>

                <div className="bg-slate-800/50 border border-slate-700 rounded-lg p-4">
                    <div className="flex items-center gap-2 mb-2">
                        <Activity className="w-5 h-5 text-blue-400" />
                        <span className="text-slate-400 text-sm">Uptime</span>
                    </div>
                    <div className="text-2xl font-bold text-white">{health.uptime_percent.toFixed(2)}%</div>
                </div>

                <div className="bg-slate-800/50 border border-slate-700 rounded-lg p-4">
                    <div className="flex items-center gap-2 mb-2">
                        <Database className="w-5 h-5 text-purple-400" />
                        <span className="text-slate-400 text-sm">Model Drift</span>
                    </div>
                    <StatusBadge status={health.model_drift_status.status} />
                </div>
            </div>

            {/* Latency Chart */}
            <div className="bg-slate-800/50 border border-slate-700 rounded-lg p-6">
                <h3 className="text-lg font-semibold text-white mb-4">API Latency (Last 3 minutes)</h3>
                <ResponsiveContainer width="100%" height={150}>
                    <LineChart data={latencyHistory}>
                        <XAxis dataKey="time" stroke="#94a3b8" tick={{ fill: '#94a3b8', fontSize: 12 }} />
                        <YAxis stroke="#94a3b8" tick={{ fill: '#94a3b8' }} />
                        <Tooltip
                            contentStyle={{
                                backgroundColor: '#1e293b',
                                border: '1px solid #334155',
                                borderRadius: '8px',
                            }}
                        />
                        <Line
                            type="monotone"
                            dataKey="latency"
                            stroke="#3b82f6"
                            strokeWidth={2}
                            dot={false}
                        />
                    </LineChart>
                </ResponsiveContainer>
            </div>

            {/* Services Status */}
            <div className="bg-slate-800/50 border border-slate-700 rounded-lg p-6">
                <h3 className="text-lg font-semibold text-white mb-4">Services</h3>
                <div className="space-y-3">
                    {health.active_services.map((service: ServiceStatus) => (
                        <div
                            key={service.name}
                            className="flex items-center justify-between p-3 bg-slate-900/50 rounded-lg"
                        >
                            <div className="flex items-center gap-3">
                                <Server className="w-5 h-5 text-slate-400" />
                                <div>
                                    <div className="font-medium text-white">{service.name}</div>
                                    <div className="text-xs text-slate-400">
                                        Last check: {new Date(service.last_check).toLocaleTimeString()}
                                    </div>
                                </div>
                            </div>
                            <div className="flex items-center gap-4">
                                <div className="text-sm text-slate-400">{service.latency_ms}ms</div>
                                <StatusBadge status={service.status} />
                            </div>
                        </div>
                    ))}
                </div>
            </div>

            {/* Data Freshness */}
            <div className="bg-slate-800/50 border border-slate-700 rounded-lg p-6">
                <h3 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
                    <Clock className="w-5 h-5" />
                    Data Freshness
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    {Object.entries(health.data_freshness).map(([key, value]) => (
                        <div key={key} className="p-3 bg-slate-900/50 rounded-lg">
                            <div className="text-sm text-slate-400 capitalize mb-1">
                                {key.replace(/_/g, ' ')}
                            </div>
                            <div className="text-white font-medium">{String(value)}</div>
                        </div>
                    ))}
                </div>
            </div>
        </div>
    );
}
