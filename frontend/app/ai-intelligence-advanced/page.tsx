// AI Intelligence Page
// Integrates all advanced analytics panels

'use client';

import React from 'react';
import dynamic from 'next/dynamic';
import EnsemblePredictionPanel from '@/components/ai-intelligence/EnsemblePredictionPanel';
import TrustIndexPanel from '@/components/ai-intelligence/TrustIndexPanel';
import SystemHealthPanel from '@/components/ai-intelligence/SystemHealthPanel';

// Dynamically import RiverMorphologyPanel to avoid SSR issues with Leaflet
const RiverMorphologyPanel = dynamic(
    () => import('@/components/ai-intelligence/RiverMorphologyPanel'),
    {
        ssr: false,
        loading: () => (
            <div className="bg-slate-800/50 rounded-lg p-6 h-[600px] flex items-center justify-center">
                <div className="text-center">
                    <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500 mx-auto mb-4" />
                    <p className="text-slate-400">Loading map...</p>
                </div>
            </div>
        )
    }
);

export default function AIIntelligencePage() {
    return (
        <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 p-6">
            <div className="max-w-7xl mx-auto space-y-8">
                {/* Page Header */}
                <div className="mb-8">
                    <h1 className="text-4xl font-bold text-white mb-2">
                        AI Intelligence Dashboard
                    </h1>
                    <p className="text-slate-400 text-lg">
                        Advanced disaster prediction and risk analytics powered by ensemble AI
                    </p>
                </div>

                {/* System Health - Always visible at top */}
                <section>
                    <SystemHealthPanel />
                </section>

                {/* Ensemble Predictions */}
                <section>
                    <EnsemblePredictionPanel />
                </section>

                {/* Trust Index */}
                <section>
                    <TrustIndexPanel />
                </section>

                {/* River Morphology */}
                <section>
                    <RiverMorphologyPanel />
                </section>
            </div>
        </div>
    );
}
