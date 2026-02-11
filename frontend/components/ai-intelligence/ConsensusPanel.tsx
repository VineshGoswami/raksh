'use client';

import { useState, useEffect } from 'react';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { AlertTriangle, Radio, CheckCircle2 } from 'lucide-react';
import { BroadcastModal } from './BroadcastModal';

interface ConsensusPanelProps {
    consensus?: {
        confidence: number;
        alert_level: number;
        action: string;
    };
    rainfall?: number;
    safeRouteLink?: string;
}

export function ConsensusPanel({ consensus, rainfall = 0, safeRouteLink }: ConsensusPanelProps) {
    const [broadcasting, setBroadcasting] = useState(false);
    const [broadcastSuccess, setBroadcastSuccess] = useState(false);

    // Default values if data not yet loaded
    const confidence = consensus?.confidence || 0;
    const alertLevel = consensus?.alert_level || 0;
    const action = consensus?.action || "Analyzing...";

    // Determine Alert Color/Text based on level
    const isCritical = alertLevel >= 4;
    const alertColor = isCritical ? "text-red-500" : "text-yellow-500";
    const borderColor = isCritical ? "border-red-500" : "border-yellow-500";
    const bgColor = isCritical ? "bg-red-500/10" : "bg-yellow-500/10";
    const alertText = isCritical ? "CRITICAL ALERT" : "WARNING";

    const [isBroadcastModalOpen, setIsBroadcastModalOpen] = useState(false);
    const [autoTriggerFired, setAutoTriggerFired] = useState(false);

    // Auto-trigger when rainfall exceeds threshold (e.g., 18mm)
    useEffect(() => {
        if (rainfall > 18 && !autoTriggerFired && !isBroadcastModalOpen) {
            setIsBroadcastModalOpen(true);
            setAutoTriggerFired(true);
        }
    }, [rainfall, autoTriggerFired, isBroadcastModalOpen]);

    const handleBroadcast = () => {
        setIsBroadcastModalOpen(true);
    };

    const [generatingReport, setGeneratingReport] = useState(false);

    const handleGenerateReport = async () => {
        setGeneratingReport(true);
        try {
            const res = await fetch('http://localhost:5000/api/dashboard/generate-report', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ type: 'pdf' })
            });

            if (res.ok) {
                // In a real app, this would trigger a download
                alert("Report generated! Downloading disaster-risk-assessment-2024.pdf...");
            }
        } catch (error) {
            console.error('Failed to generate report', error);
        } finally {
            setGeneratingReport(false);
        }
    };

    return (
        <Card className="h-full bg-gradient-to-br from-navy-800 to-navy-900 border-blue-500/20">
            <CardHeader>
                <div className="flex items-center gap-2">
                    <Radio className="w-5 h-5 text-blue-500 animate-pulse" />
                    <CardTitle className="text-blue-400">System Consensus</CardTitle>
                </div>
                <p className="text-xs text-foreground/60 mt-1">
                    ENSEMBLE • AGGREGATED INTELLIGENCE
                </p>
            </CardHeader>

            <CardContent>
                {/* Recommended Action Level */}
                <div className="mb-6">
                    <div className="flex items-center gap-2 mb-3">
                        <Badge variant="critical" size="sm">PROCESSING LIVE</Badge>
                    </div>
                    <h3 className="text-sm font-medium text-foreground/70 mb-2">
                        Recommended Action Level
                    </h3>
                    <div className={`${bgColor} border-2 ${borderColor} rounded-lg p-4 mb-4`}>
                        <div className="flex items-center gap-3 mb-2">
                            <AlertTriangle className={`w-8 h-8 ${alertColor}`} />
                            <div>
                                <h2 className={`text-3xl font-bold ${alertColor}`}>LEVEL {alertLevel}</h2>
                                <p className={`text-sm ${alertColor.replace('500', '400')}`}>{action}</p>
                            </div>
                        </div>
                    </div>

                    <Button
                        variant="ghost"
                        className="w-full text-blue-400 hover:text-blue-300 hover:bg-blue-500/10"
                        onClick={handleGenerateReport}
                        disabled={generatingReport}
                    >
                        {generatingReport ? "Generating Report..." : "📄 Generate Detailed Report"}
                    </Button>
                </div>
            </CardContent>

            <BroadcastModal
                isOpen={isBroadcastModalOpen}
                onClose={() => setIsBroadcastModalOpen(false)}
                alertLevel={`LEVEL ${alertLevel} - ${alertText}`}
                defaultMessage={
                    rainfall > 18
                        ? `🚨 *AUTOMATED ALERT*: Critical Rainfall Detected (${rainfall}mm). Immediate Flood Warning for Low-lying areas.`
                        : `🚨 *${alertText}*: ${action} recommended immediately. High confidence AI prediction.`
                }
            />
        </Card>
    );
}
