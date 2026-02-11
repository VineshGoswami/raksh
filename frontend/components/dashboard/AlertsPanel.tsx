'use client';

import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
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
        <Card className="h-full">
            <CardHeader>
                <div className="flex items-center justify-between">
                    <CardTitle>Live Alerts</CardTitle>
                    <Badge variant="info" size="sm">Real-time</Badge>
                </div>
            </CardHeader>
            <CardContent>
                <div className="space-y-3 max-h-[600px] overflow-y-auto">
                    {alerts.map((alert) => (
                        <div
                            key={alert.id}
                            className="flex gap-3 p-3 rounded-lg bg-navy-950/40 border border-navy-700/20 hover:border-indigo-500/30 hover:bg-navy-900/40 transition-all group"
                        >
                            <div className={`mt-0.5 ${alert.level === 'CRITICAL' ? 'text-rose-500' :
                                alert.level === 'WARNING' ? 'text-amber-500' :
                                    'text-indigo-400'
                                }`}>
                                {getAlertIcon(alert.level)}
                            </div>
                            <div className="flex-1 min-w-0">
                                <div className="flex items-start justify-between gap-2 mb-1">
                                    <h4 className="text-sm font-semibold text-foreground group-hover:text-indigo-300 transition-colors">
                                        {alert.title}
                                    </h4>
                                    <Badge variant={getAlertVariant(alert.level)} size="sm">
                                        {alert.level}
                                    </Badge>
                                </div>
                                <p className="text-sm text-foreground/60 mb-2 leading-relaxed">
                                    {alert.description}
                                </p>
                                {alert.location && (
                                    <p className="text-[10px] font-bold uppercase tracking-wider text-foreground/40">
                                        📍 {alert.location}
                                    </p>
                                )}
                                <p className="text-[10px] text-foreground/30 mt-1 font-medium">
                                    {formatDistanceToNow(new Date(alert.timestamp), { addSuffix: true })}
                                </p>
                            </div>
                        </div>
                    ))}
                </div>
            </CardContent>
        </Card>
    );
}
