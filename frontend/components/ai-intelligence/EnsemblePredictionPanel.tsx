// Ensemble Prediction Panel Component
// Enterprise-grade React component with TypeScript, loading states, and error handling

'use client';

import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import {
    LineChart,
    Line,
    BarChart,
    Bar,
    XAxis,
    YAxis,
    CartesianGrid,
    Tooltip,
    Legend,
    ResponsiveContainer,
} from 'recharts';
import { AlertCircle, TrendingUp, Activity, CheckCircle2 } from 'lucide-react';
import { apiService } from '@/lib/api.service';
import type {
    EnsemblePrediction,
    PredictionTrend,
    ExplainabilityData,
} from '@/types/api.types';

interface MetricCardProps {
    title: string;
    value: number;
    unit: string;
    icon: React.ReactNode;
    color: string;
}

const MetricCard: React.FC<MetricCardProps> = ({ title, value, unit, icon, color }) => (
    <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="bg-slate-800/50 backdrop-blur-sm border border-slate-700 rounded-lg p-6 hover:border-slate-600 transition-colors"
    >
        <div className="flex items-center justify-between mb-4">
            <span className="text-slate-400 text-sm font-medium">{title}</span>
            <div className={`p-2 rounded-lg ${color}`}>{icon}</div>
        </div>
        <div className="flex items-baseline gap-2">
            <span className="text-3xl font-bold text-white">{value.toFixed(1)}</span>
            <span className="text-slate-400 text-sm">{unit}</span>
        </div>
    </motion.div>
);

const LoadingSkeleton: React.FC = () => (
    <div className="space-y-6 animate-pulse">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            {[...Array(4)].map((_, i) => (
                <div key={i} className="bg-slate-800/50 h-32 rounded-lg" />
            ))}
        </div>
        <div className="bg-slate-800/50 h-96 rounded-lg" />
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="bg-slate-800/50 h-80 rounded-lg" />
            <div className="bg-slate-800/50 h-80 rounded-lg" />
        </div>
    </div>
);

const ErrorFallback: React.FC<{ error: string; onRetry: () => void }> = ({
    error,
    onRetry,
}) => (
    <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        className="bg-red-900/20 border border-red-800 rounded-lg p-8 text-center"
    >
        <AlertCircle className="w-12 h-12 text-red-500 mx-auto mb-4" />
        <h3 className="text-xl font-semibold text-white mb-2">Failed to Load Data</h3>
        <p className="text-slate-400 mb-6">{error}</p>
        <button
            onClick={onRetry}
            className="px-6 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg transition-colors"
        >
            Retry
        </button>
    </motion.div>
);

export default function EnsemblePredictionPanel() {
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [prediction, setPrediction] = useState<EnsemblePrediction | null>(null);
    const [trends, setTrends] = useState<PredictionTrend[]>([]);
    const [explainability, setExplainability] = useState<ExplainabilityData | null>(null);

    const fetchData = async () => {
        try {
            setLoading(true);
            setError(null);

            const [predData, trendData, explainData] = await Promise.all([
                apiService.getLatestPrediction(),
                apiService.getPredictionTrends(72),
                apiService.getExplainability(),
            ]);

            setPrediction(predData);
            setTrends(trendData);
            setExplainability(explainData);
        } catch (err: any) {
            setError(err.message || 'Failed to fetch prediction data');
            console.error('Error fetching data:', err);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchData();
        // Refresh every 5 minutes
        const interval = setInterval(fetchData, 5 * 60 * 1000);
        return () => clearInterval(interval);
    }, []);

    if (loading) return <LoadingSkeleton />;
    if (error) return <ErrorFallback error={error} onRetry={fetchData} />;
    if (!prediction || !explainability) return null;

    return (
        <div className="space-y-6">
            {/* Header */}
            <div className="flex items-center justify-between">
                <div>
                    <h2 className="text-2xl font-bold text-white">Ensemble Predictions</h2>
                    <p className="text-slate-400 text-sm mt-1">
                        AI-powered disaster forecasting with {prediction.ensemble_agreement.toFixed(0)}%
                        model agreement
                    </p>
                </div>
                <div className="flex items-center gap-2 text-sm text-slate-400">
                    <Activity className="w-4 h-4" />
                    <span>Last updated: {new Date(prediction.timestamp).toLocaleTimeString()}</span>
                </div>
            </div>

            {/* Metric Cards */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                <MetricCard
                    title="Flood Probability"
                    value={prediction.flood_probability}
                    unit="%"
                    icon={<TrendingUp className="w-5 h-5 text-blue-400" />}
                    color="bg-blue-500/10"
                />
                <MetricCard
                    title="Landslide Probability"
                    value={prediction.landslide_probability}
                    unit="%"
                    icon={<AlertCircle className="w-5 h-5 text-orange-400" />}
                    color="bg-orange-500/10"
                />
                <MetricCard
                    title="Confidence Score"
                    value={prediction.confidence_score}
                    unit="%"
                    icon={<CheckCircle2 className="w-5 h-5 text-green-400" />}
                    color="bg-green-500/10"
                />
                <MetricCard
                    title="Ensemble Agreement"
                    value={prediction.ensemble_agreement}
                    unit="%"
                    icon={<Activity className="w-5 h-5 text-purple-400" />}
                    color="bg-purple-500/10"
                />
            </div>

            {/* 72-Hour Trend */}
            <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.1 }}
                className="bg-slate-800/50 backdrop-blur-sm border border-slate-700 rounded-lg p-6"
            >
                <h3 className="text-lg font-semibold text-white mb-4">72-Hour Trend</h3>
                <ResponsiveContainer width="100%" height={300}>
                    <LineChart data={trends}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
                        <XAxis
                            dataKey="timestamp"
                            stroke="#94a3b8"
                            tick={{ fill: '#94a3b8' }}
                            tickFormatter={(value) => new Date(value).toLocaleDateString()}
                        />
                        <YAxis stroke="#94a3b8" tick={{ fill: '#94a3b8' }} />
                        <Tooltip
                            contentStyle={{
                                backgroundColor: '#1e293b',
                                border: '1px solid #334155',
                                borderRadius: '8px',
                            }}
                            labelStyle={{ color: '#94a3b8' }}
                        />
                        <Legend wrapperStyle={{ color: '#94a3b8' }} />
                        <Line
                            type="monotone"
                            dataKey="flood_probability"
                            stroke="#3b82f6"
                            strokeWidth={2}
                            dot={{ fill: '#3b82f6' }}
                            name="Flood %"
                        />
                        <Line
                            type="monotone"
                            dataKey="landslide_probability"
                            stroke="#f97316"
                            strokeWidth={2}
                            dot={{ fill: '#f97316' }}
                            name="Landslide %"
                        />
                        <Line
                            type="monotone"
                            dataKey="confidence"
                            stroke="#10b981"
                            strokeWidth={2}
                            dot={{ fill: '#10b981' }}
                            name="Confidence %"
                        />
                    </LineChart>
                </ResponsiveContainer>
            </motion.div>

            {/* Charts Grid */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* Accuracy Comparison */}
                <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.2 }}
                    className="bg-slate-800/50 backdrop-blur-sm border border-slate-700 rounded-lg p-6"
                >
                    <h3 className="text-lg font-semibold text-white mb-4">
                        Model Accuracy Comparison
                    </h3>
                    <ResponsiveContainer width="100%" height={280}>
                        <BarChart data={explainability.baseline_comparison}>
                            <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
                            <XAxis dataKey="model_name" stroke="#94a3b8" tick={{ fill: '#94a3b8' }} />
                            <YAxis stroke="#94a3b8" tick={{ fill: '#94a3b8' }} />
                            <Tooltip
                                contentStyle={{
                                    backgroundColor: '#1e293b',
                                    border: '1px solid #334155',
                                    borderRadius: '8px',
                                }}
                            />
                            <Legend wrapperStyle={{ color: '#94a3b8' }} />
                            <Bar dataKey="accuracy" fill="#3b82f6" name="Accuracy" />
                            <Bar dataKey="roc_auc" fill="#10b981" name="ROC-AUC" />
                        </BarChart>
                    </ResponsiveContainer>
                </motion.div>

                {/* SHAP Feature Importance */}
                <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.3 }}
                    className="bg-slate-800/50 backdrop-blur-sm border border-slate-700 rounded-lg p-6"
                >
                    <h3 className="text-lg font-semibold text-white mb-4">
                        Feature Importance (SHAP)
                    </h3>
                    <ResponsiveContainer width="100%" height={280}>
                        <BarChart data={explainability.shap_values} layout="vertical">
                            <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
                            <XAxis type="number" stroke="#94a3b8" tick={{ fill: '#94a3b8' }} />
                            <YAxis
                                type="category"
                                dataKey="feature_name"
                                stroke="#94a3b8"
                                tick={{ fill: '#94a3b8' }}
                                width={120}
                            />
                            <Tooltip
                                contentStyle={{
                                    backgroundColor: '#1e293b',
                                    border: '1px solid #334155',
                                    borderRadius: '8px',
                                }}
                            />
                            <Bar dataKey="importance" fill="#8b5cf6" />
                        </BarChart>
                    </ResponsiveContainer>
                </motion.div>
            </div>
        </div>
    );
}
