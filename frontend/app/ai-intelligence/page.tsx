'use client';

import { useState, useEffect } from 'react';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { Header } from '@/components/layout/Header';
import { RiskModelCard } from '@/components/ai-intelligence/RiskModelCard';
import { ConsensusPanel } from '@/components/ai-intelligence/ConsensusPanel';
import { SystemStats } from '@/components/ai-intelligence/SystemStats';
import { EarthView } from '@/components/ai-intelligence/EarthView';
import { Button } from '@/components/ui/Button';
import { FileText, History, Loader2 } from 'lucide-react';
import { api } from '@/lib/api';
import { RiskPrediction, VulnerabilityRankingsResponse, SystemHealthResponse } from '@/types/api';

export default function AIIntelligencePage() {
    const [prediction, setPrediction] = useState<RiskPrediction | null>(null);
    const [rankings, setRankings] = useState<VulnerabilityRankingsResponse | null>(null);
    const [health, setHealth] = useState<SystemHealthResponse | null>(null);
    const [isLoading, setIsLoading] = useState(true);
    const [trainingState, setTrainingState] = useState<any>(null);
    const [isTraining, setIsTraining] = useState(false);

    const fetchAIData = async () => {
        try {
            setIsLoading(true);
            const [predData, rankData, healthData] = await Promise.all([
                api.getCurrentPrediction(),
                api.getVulnerabilityRankings(),
                api.getSystemHealth()
            ]);
            setPrediction(predData);
            setRankings(rankData);
            setHealth(healthData);

            // Fetch training status
            const status = await api.getTrainingStatus();
            setTrainingState(status);
        } catch (error) {
            console.error('Error fetching AI data:', error);
        } finally {
            setIsLoading(false);
        }
    };

    useEffect(() => {
        fetchAIData();

        // Poll training status if training is in progress
        const interval = setInterval(async () => {
            const status = await api.getTrainingStatus();
            setTrainingState(status);
            if (status.is_training) {
                setIsTraining(true);
            } else if (isTraining) {
                setIsTraining(false);
                fetchAIData(); // Refresh data after training
            }
        }, 5000);

        return () => clearInterval(interval);
    }, [isTraining]);

    const handleStartTraining = async () => {
        try {
            await api.startTraining();
            setIsTraining(true);
        } catch (err) {
            console.error('Failed to start training:', err);
        }
    };

    if (isLoading) {
        return (
            <DashboardLayout>
                <div className="h-[calc(100vh-80px)] flex items-center justify-center flex-col gap-4">
                    <div className="w-12 h-12 border-4 border-indigo-500/30 border-t-indigo-500 rounded-full animate-spin"></div>
                    <p className="text-indigo-400 font-bold animate-pulse uppercase tracking-widest text-xs">Calibrating Neural Models...</p>
                </div>
            </DashboardLayout>
        );
    }

    return (
        <DashboardLayout>
            <Header
                title="Disaster AI Intelligence Panel // V2"
                subtitle="Real-time predictive modeling for active disaster zones. Neural consensus active."
                showNotifications={false}
            />

            <div className="p-8 space-y-6">
                {/* Action Buttons */}
                <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                        <span className="px-3 py-1 bg-indigo-500/10 text-indigo-400 border border-indigo-500/20 rounded-full text-[10px] font-bold uppercase tracking-wider">
                            🛡️ NEURAL SHIELD ACTIVE
                        </span>
                        <span className="text-[10px] uppercase font-bold text-foreground/40 tracking-widest">
                            ⏰ {new Date().toLocaleTimeString()} UTC
                        </span>
                    </div>
                    <div className="flex gap-3">
                        <Button variant="ghost" size="sm">
                            <FileText className="w-4 h-4 mr-2" />
                            Generate Report
                        </Button>
                    </div>
                </div>

                {/* Risk Models and Consensus */}
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                    <RiskModelCard model={{
                        name: 'Flood Risk Model',
                        type: 'flood',
                        probability: (prediction?.floodRisk || 0),
                        confidence: prediction?.confidence || 0,
                        precision: trainingState?.accuracy || 88,
                        status: (prediction?.floodRisk || 0) > 70 ? 'CRITICAL' : 'MONITOR',
                        lastUpdate: 'Just now',
                        description: 'Real-time neural inference from hydraulic sensors.'
                    }} />
                    <RiskModelCard model={{
                        name: 'Landslide Risk Model',
                        type: 'landslide',
                        probability: (prediction?.landslideRisk || 0),
                        confidence: prediction?.confidence || 0,
                        precision: 75,
                        status: (prediction?.landslideRisk || 0) > 70 ? 'CRITICAL' : 'MONITOR',
                        lastUpdate: 'Just now',
                        description: 'Based on soil saturation and slope stability indices.'
                    }} />
                    <div className="space-y-6">
                        <ConsensusPanel />
                        {trainingState?.is_training && (
                            <div className="p-4 bg-indigo-500/10 border border-indigo-500/20 rounded-xl space-y-3">
                                <div className="flex items-center justify-between">
                                    <span className="text-[10px] font-bold text-indigo-400 uppercase">Neural Training In Progress</span>
                                    <span className="text-[10px] font-bold text-indigo-400">{(trainingState?.progress || 0).toFixed(0)}%</span>
                                </div>
                                <div className="w-full bg-indigo-500/10 rounded-full h-1.5 overflow-hidden">
                                    <div
                                        className="bg-indigo-500 h-full transition-all duration-500"
                                        style={{ width: `${trainingState?.progress || 0}%` }}
                                    />
                                </div>
                                <div className="flex justify-between text-[8px] text-foreground/40 font-mono">
                                    <span>LOSS: {(trainingState?.current_loss || 0).toFixed(6)}</span>
                                    <span>EPOCH: {trainingState?.epochs_completed || 0}/{trainingState?.total_epochs || 0}</span>
                                </div>
                            </div>
                        )}
                    </div>
                </div>

                {/* System Stats */}
                <SystemStats
                    satellites={{ online: 14, total: 16 }}
                    sensors={{
                        active: health?.sensors.active || 0,
                        total: health?.sensors.total || 0
                    }}
                    latency={parseInt(health?.latency || '0')}
                    teams={8}
                />

                {/* Earth View */}
                <EarthView />
            </div>
        </DashboardLayout>
    );
}

