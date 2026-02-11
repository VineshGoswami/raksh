'use client';

import { Card, CardTitle, CardContent } from '@/components/ui/Card';
import { Alert } from '@/types';
import { AlertTriangle, Info, AlertCircle } from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';

interface AlertsPanelProps {
    alerts: Alert[];
}

export function AlertsPanel({ alerts }: AlertsPanelProps) {
    const getAlertIcon = (level: string) => {
        switch (level) {
            case 'CRITICAL':
                return <AlertTriangle className="w-5 h-5" />;
            case 'WARNING':
                return <AlertCircle className="w-5 h-5" />;
            default:
                return <Info className="w-5 h-5" />;
        }
    };

    const getAlertVariant = (level: string): 'critical' | 'warning' | 'info' => {
        switch (level) {
            case 'CRITICAL':
                return 'critical';
            case 'WARNING':
                return 'warning';
            default:
                return 'info';
        }
    };

    return (
        <Card className="h-full bg-[#202124] border-0 shadow-2xl overflow-hidden flex flex-col rounded-xl font-sans ring-1 ring-[#5f6368]/30">
            <div className="flex items-center justify-between px-4 py-3 bg-[#8ab4f8]">
                <div className="flex items-center gap-2">
                    <AlertTriangle className="w-5 h-5 text-[#202124]" />
                    <CardTitle className="text-[#202124] text-sm font-bold uppercase tracking-wider">Live Alerts</CardTitle>
                </div>
                <div className="flex items-center gap-1.5 px-2 py-0.5 bg-[#202124]/10 rounded-full">
                    <div className="w-1.5 h-1.5 bg-[#202124] rounded-full animate-pulse" />
                    <span className="text-[10px] font-bold text-[#202124] uppercase tracking-wide">Real-time</span>
                </div>
            </div>

            <CardContent className="p-0">
                <div className="space-y-0 max-h-[600px] overflow-y-auto divide-y divide-[#5f6368]/30">
                    {alerts.map((alert) => (
                        <div
                            key={alert.id}
                            className="flex gap-4 p-4 hover:bg-[#303134] transition-colors group relative"
                        >
                            {/* Severity Indicator Line */}
                            <div className={`absolute left-0 top-0 bottom-0 w-1 ${alert.level === 'CRITICAL' ? 'bg-[#ea4335]' :
                                alert.level === 'WARNING' ? 'bg-[#fbbc04]' :
                                    'bg-[#8ab4f8]'
                                }`} />

                            <div className={`mt-1 bg-[#202124] p-2 rounded-full h-fit shrink-0 ${alert.level === 'CRITICAL' ? 'text-[#ea4335]' :
                                alert.level === 'WARNING' ? 'text-[#fbbc04]' :
                                    'text-[#8ab4f8]'
                                }`}>
                                {getAlertIcon(alert.level)}
                            </div>

                            <div className="flex-1 min-w-0">
                                <div className="flex items-start justify-between gap-2 mb-1">
                                    <h4 className="text-sm font-bold text-[#e8eaed] group-hover:text-[#8ab4f8] transition-colors leading-tight">
                                        {alert.title}
                                    </h4>
                                    <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded border ${alert.level === 'CRITICAL' ? 'bg-[#ea4335]/10 text-[#ea4335] border-[#ea4335]/20' :
                                        alert.level === 'WARNING' ? 'bg-[#fbbc04]/10 text-[#fbbc04] border-[#fbbc04]/20' :
                                            'bg-[#8ab4f8]/10 text-[#8ab4f8] border-[#8ab4f8]/20'
                                        }`}>
                                        {alert.level}
                                    </span>
                                </div>
                                <p className="text-xs text-[#9aa0a6] mb-2 leading-relaxed font-medium">
                                    {alert.description}
                                </p>
                                <div className="flex items-center justify-between mt-2">
                                    {alert.location && (
                                        <p className="text-[10px] font-bold uppercase tracking-widest text-[#9aa0a6] flex items-center gap-1">
                                            <span className="text-[#ea4335]">📍</span> {alert.location}
                                        </p>
                                    )}
                                    <p className="text-[10px] text-[#5f6368] font-medium">
                                        {formatDistanceToNow(new Date(alert.timestamp), { addSuffix: true })}
                                    </p>
                                </div>
                            </div>
                        </div>
                    ))}
                </div>
            </CardContent>
        </Card>
    );
}
