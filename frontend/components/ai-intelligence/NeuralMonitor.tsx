'use client';

import { useEffect, useRef, useState } from 'react';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/Card';
import { Brain, Cpu, Activity, Database } from 'lucide-react';

interface TelemetryPoint {
    id: string;
    type: string;
    raw: string;
    timestamp: string;
}

export function NeuralMonitor({ telemetry }: { telemetry: TelemetryPoint[] }) {
    const [processedCount, setProcessedCount] = useState(0);

    useEffect(() => {
        if (telemetry.length > 0) {
            setProcessedCount(prev => prev + telemetry.length);
        }
    }, [telemetry]);

    return (
        <Card className="bg-[#050510] border-indigo-500/20 shadow-[0_0_30px_rgba(79,70,229,0.1)] overflow-hidden h-full flex flex-col">
            <CardHeader className="border-b border-indigo-500/10 bg-indigo-500/5">
                <div className="flex justify-between items-center">
                    <CardTitle className="text-indigo-400 flex items-center gap-2 text-sm font-bold uppercase tracking-widest">
                        <Brain className="w-4 h-4" />
                        Neural Data Pipeline
                    </CardTitle>
                    <div className="flex items-center gap-2">
                        <span className="w-2 h-2 bg-indigo-500 rounded-full animate-pulse shadow-[0_0_8px_#6366f1]" />
                        <span className="text-[10px] text-indigo-300 font-mono">STREAMS ACTIVE</span>
                    </div>
                </div>
            </CardHeader>
            <CardContent className="p-0 flex-1 flex flex-col min-h-0">
                {/* Visual Neural Map Placeholder */}
                <div className="flex-1 min-h-[250px] bg-[#0a0b1e] relative overflow-hidden flex items-center justify-center border-b border-indigo-500/10">
                    <div className="absolute inset-0 opacity-10" style={{ backgroundImage: 'radial-gradient(circle at 2px 2px, #6366f1 1px, transparent 0)', backgroundSize: '24px 24px' }} />

                    {/* Floating Nodes */}
                    <div className="relative z-10 flex gap-8">
                        <div className="flex flex-col items-center gap-2">
                            <div className="w-12 h-12 rounded-full bg-indigo-500/20 border border-indigo-500/40 flex items-center justify-center animate-pulse">
                                <Cpu className="w-6 h-6 text-indigo-400" />
                            </div>
                            <span className="text-[10px] text-indigo-300/60 font-mono">HYDRAULIC</span>
                        </div>
                        <div className="flex flex-col items-center gap-2">
                            <div className="w-12 h-12 rounded-full bg-blue-500/20 border border-blue-500/40 flex items-center justify-center animate-pulse [animation-delay:0.5s]">
                                <Activity className="w-6 h-6 text-blue-400" />
                            </div>
                            <span className="text-[10px] text-blue-300/60 font-mono">GEOLOGIC</span>
                        </div>
                        <div className="flex flex-col items-center gap-2">
                            <div className="w-12 h-12 rounded-full bg-cyan-500/20 border border-cyan-500/40 flex items-center justify-center animate-pulse [animation-delay:1s]">
                                <Database className="w-6 h-6 text-cyan-400" />
                            </div>
                            <span className="text-[10px] text-cyan-300/60 font-mono">SATELLITE</span>
                        </div>
                    </div>

                    {/* Connection Lines (SVG) */}
                    <svg className="absolute inset-0 w-full h-full pointer-events-none">
                        <line x1="0" y1="50%" x2="100%" y2="50%" stroke="rgba(99,102,241,0.1)" strokeWidth="1" />
                        <circle cx="50%" cy="50%" r="80" fill="none" stroke="rgba(99,102,241,0.05)" strokeWidth="40" />
                    </svg>
                </div>

                {/* Raw Telemetry Log */}
                <div className="h-64 bg-black/40 font-mono p-4 overflow-y-auto">
                    <div className="flex items-center justify-between mb-4 border-b border-white/5 pb-2">
                        <span className="text-[10px] text-gray-500 font-bold uppercase">Raw Ingestion Feed</span>
                        <span className="text-[10px] text-indigo-400 font-bold">{processedCount} PKTS PROC</span>
                    </div>
                    <div className="space-y-1.5">
                        {telemetry.map((t, i) => (
                            <div key={i} className="flex gap-4 text-[10px] animate-in slide-in-from-left duration-300">
                                <span className="text-gray-600">[{new Date(t.timestamp).toLocaleTimeString()}]</span>
                                <span className="text-indigo-400 font-bold w-8">{t.type}</span>
                                <span className="text-emerald-500">{t.raw}</span>
                                <span className="text-gray-500 truncate">{t.id} -- NODE_AUTH_OK</span>
                            </div>
                        ))}
                        {telemetry.length === 0 && (
                            <p className="text-gray-700 italic text-[10px]">Waiting for downstream telemetry...</p>
                        )}
                    </div>
                </div>
            </CardContent>
        </Card>
    );
}
