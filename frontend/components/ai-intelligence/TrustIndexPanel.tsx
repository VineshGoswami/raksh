// Trust Index Panel Component
// Displays alert reliability with circular gauge and trend chart

'use client';

import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { Shield, TrendingUp, AlertCircle, Info } from 'lucide-react';
import { apiService } from '@/lib/api.service';
import type { TrustScore, TrustTrend } from '@/types/api.types';

const CircularGauge: React.FC<{ score: number; size?: number }> = ({ score, size = 200 }) => {
    const radius = size / 2 - 10;
    const circumference = 2 * Math.PI * radius;
    const offset = circumference - (score / 100) * circumference;

    const getColor = (score: number) => {
        if (score >= 80) return '#10b981';
        if (score >= 60) return '#f59e0b';
        if (score >= 40) return '#f97316';
        return '#ef4444';
    };

    return (
        <div className="relative" style={{ width: size, height: size }}>
            <svg className="transform -rotate-90" width={size} height={size}>
                {/* Background circle */}
                <circle
                    cx={size / 2}
                    cy={size / 2}
                    r={radius}
                    stroke="#334155"
                    strokeWidth="12"
                    fill="none"
                />
                {/* Progress circle */}
                <motion.circle
                    cx={size / 2}
                    cy={size / 2}
                    r={radius}
                    stroke={getColor(score)}
                    strokeWidth="12"
                    fill="none"
                    strokeDasharray={circumference}
                    strokeDashoffset={offset}
                    strokeLinecap="round"
                    initial={{ strokeDashoffset: circumference }}
                    animate={{ strokeDashoffset: offset }}
                    transition={{ duration: 1, ease: 'easeOut' }}
                />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center">
                <div className="text-4xl font-bold text-white">{score.toFixed(0)}</div>
                <div className="text-sm text-slate-400">Trust Score</div>
            </div>
        </div>
    );
};

export default function TrustIndexPanel() {
    const [loading, setLoading] = useState(true);
    const [trustScore, setTrustScore] = useState<TrustScore | null>(null);
    const [trends, setTrends] = useState<TrustTrend[]>([]);

    useEffect(() => {
        const fetchData = async () => {
            try {
                const [scoreData, trendData] = await Promise.all([
                    apiService.getLatestTrustScore(),
                    apiService.getTrustTrends(30),
                ]);
                setTrustScore(scoreData);
                setTrends(trendData);
            } catch (err) {
                console.error('Error fetching trust data:', err);
            } finally {
                setLoading(false);
            }
        };

        fetchData();
    }, []);

    if (loading || !trustScore) {
        return (
            <div className="bg-slate-800/50 rounded-lg p-6 h-96 flex items-center justify-center">
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500" />
            </div>
        );
    }

    const getBandColor = (band: string) => {
        const colors = {
            HIGH: 'bg-green-500/20 text-green-400 border-green-500',
            MEDIUM: 'bg-yellow-500/20 text-yellow-400 border-yellow-500',
            LOW: 'bg-orange-500/20 text-orange-400 border-orange-500',
            VERY_LOW: 'bg-red-500/20 text-red-400 border-red-500',
        };
        return colors[band as keyof typeof colors];
    };

    return (
        <div className="space-y-6">
            <div>
                <h2 className="text-2xl font-bold text-white flex items-center gap-2">
                    <Shield className="w-6 h-6" />
                    Alert Trust Index
                </h2>
                <p className="text-slate-400 text-sm mt-1">
                    Reliability scoring to reduce alert fatigue
                </p>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* Gauge */}
                <div className="bg-slate-800/50 border border-slate-700 rounded-lg p-6">
                    <div className="flex flex-col items-center">
                        <CircularGauge score={trustScore.trust_score} />
                        <div className="mt-6 w-full space-y-3">
                            <div className="flex items-center justify-between">
                                <span className="text-slate-400">Reliability Band</span>
                                <span className={`px-3 py-1 rounded-full text-sm font-medium border ${getBandColor(trustScore.reliability_band)}`}>
                                    {trustScore.reliability_band}
                                </span>
                            </div>
                            <div className="flex items-center justify-between">
                                <span className="text-slate-400">Classification</span>
                                <span className="text-white font-medium text-sm">
                                    {trustScore.alert_classification.replace(/_/g, ' ')}
                                </span>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Components Breakdown */}
                <div className="bg-slate-800/50 border border-slate-700 rounded-lg p-6">
                    <h3 className="text-lg font-semibold text-white mb-4">Score Components</h3>
                    <div className="space-y-4">
                        {Object.entries(trustScore.components).map(([key, value]) => (
                            <div key={key}>
                                <div className="flex items-center justify-between mb-1">
                                    <span className="text-sm text-slate-400 capitalize">
                                        {key.replace(/_/g, ' ')}
                                    </span>
                                    <span className="text-sm font-medium text-white">
                                        {((value as number) * 100).toFixed(1)}%
                                    </span>
                                </div>
                                <div className="w-full bg-slate-700 rounded-full h-2">
                                    <motion.div
                                        className="bg-blue-500 h-2 rounded-full"
                                        initial={{ width: 0 }}
                                        animate={{ width: `${(value as number) * 100}%` }}
                                        transition={{ duration: 0.8, delay: 0.2 }}
                                    />
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            </div>

            {/* Trend Chart */}
            <div className="bg-slate-800/50 border border-slate-700 rounded-lg p-6">
                <h3 className="text-lg font-semibold text-white mb-4">30-Day Trust Trend</h3>
                <ResponsiveContainer width="100%" height={250}>
                    <LineChart data={trends}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
                        <XAxis
                            dataKey="date"
                            stroke="#94a3b8"
                            tick={{ fill: '#94a3b8' }}
                            tickFormatter={(value) => new Date(value).toLocaleDateString()}
                        />
                        <YAxis stroke="#94a3b8" tick={{ fill: '#94a3b8' }} domain={[0, 100]} />
                        <Tooltip
                            contentStyle={{
                                backgroundColor: '#1e293b',
                                border: '1px solid #334155',
                                borderRadius: '8px',
                            }}
                        />
                        <Line
                            type="monotone"
                            dataKey="trust_score"
                            stroke="#10b981"
                            strokeWidth={2}
                            dot={{ fill: '#10b981' }}
                            name="Trust Score"
                        />
                        <Line
                            type="monotone"
                            dataKey="accuracy"
                            stroke="#3b82f6"
                            strokeWidth={2}
                            dot={{ fill: '#3b82f6' }}
                            name="Accuracy %"
                        />
                    </LineChart>
                </ResponsiveContainer>
            </div>

            {/* Historical Context */}
            <div className="bg-slate-800/50 border border-slate-700 rounded-lg p-6">
                <h3 className="text-lg font-semibold text-white mb-4">Historical Context</h3>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                    <div>
                        <div className="text-2xl font-bold text-white">
                            {trustScore.historical_context.total_alerts_issued}
                        </div>
                        <div className="text-sm text-slate-400">Total Alerts</div>
                    </div>
                    <div>
                        <div className="text-2xl font-bold text-green-400">
                            {trustScore.historical_context.correct_predictions}
                        </div>
                        <div className="text-sm text-slate-400">Correct</div>
                    </div>
                    <div>
                        <div className="text-2xl font-bold text-red-400">
                            {trustScore.historical_context.false_alarms}
                        </div>
                        <div className="text-sm text-slate-400">False Alarms</div>
                    </div>
                    <div>
                        <div className="text-2xl font-bold text-blue-400">
                            {trustScore.historical_context.accuracy_percent.toFixed(1)}%
                        </div>
                        <div className="text-sm text-slate-400">Accuracy</div>
                    </div>
                </div>
            </div>

            {/* Recommendation */}
            <div className="bg-blue-900/20 border border-blue-800 rounded-lg p-4 flex gap-3">
                <Info className="w-5 h-5 text-blue-400 flex-shrink-0 mt-0.5" />
                <div>
                    <div className="font-medium text-white mb-1">Recommendation</div>
                    <div className="text-sm text-slate-300">{trustScore.recommendation}</div>
                </div>
            </div>
        </div>
    );
}
