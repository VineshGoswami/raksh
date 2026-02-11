'use client';

import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { ProgressBar } from '@/components/ui/ProgressBar';
import { TrendingUp, TrendingDown } from 'lucide-react';
import { RiskModel } from '@/types';

interface RiskModelCardProps {
    model: RiskModel;
}

export function RiskModelCard({ model }: RiskModelCardProps) {
    const getStatusColor = (status: string): 'critical' | 'warning' | 'info' | 'success' => {
        if (status === 'CRITICAL') return 'critical';
        if (status === 'HIGH PROBABILITY') return 'warning';
        if (status === 'MONITOR') return 'info';
        return 'success';
    };

    const getIconColor = (type: string) => {
        return type === 'flood' ? 'text-blue-500' : 'text-orange-500';
    };

    const icon = model.type === 'flood' ? '💧' : '⚠️';

    return (
        <Card className="h-full overflow-hidden relative">
            <CardHeader>
                <div className="flex items-start justify-between">
                    <div className="flex items-center gap-3">
                        <div className={`text-3xl ${getIconColor(model.type)}`}>
                            {icon}
                        </div>
                        <div>
                            <CardTitle className="text-lg">{model.name}</CardTitle>
                            <p className="text-xs text-foreground/60 mt-1">
                                VER {model.type === 'flood' ? '4.2' : '1.1'} • REGION: {model.type === 'flood' ? 'SOUTH-EAST' : 'NORTH-HILL'}
                            </p>
                        </div>
                    </div>
                    <Badge variant={getStatusColor(model.status)} size="sm">
                        {model.status}
                    </Badge>
                </div>
            </CardHeader>

            <CardContent>
                {/* Probability Score */}
                <div className="mb-6">
                    <div className="flex items-baseline gap-2 mb-2">
                        <span className="text-5xl font-bold text-foreground">
                            {typeof model.probability === 'number' ? model.probability.toFixed(1) : model.probability}
                        </span>
                        <span className="text-2xl text-foreground/60">%</span>
                        <div className="flex items-center gap-1 ml-2">
                            {model.probability > 50 ? (
                                <TrendingUp className="w-5 h-5 text-red-500" />
                            ) : (
                                <TrendingDown className="w-5 h-5 text-green-500" />
                            )}
                            <span className={`text-sm font-medium ${model.probability > 50 ? 'text-red-500' : 'text-green-500'}`}>
                                +{Math.abs(model.probability - 50).toFixed(1)}%
                            </span>
                            <span className="text-xs text-foreground/60">in last 12h</span>
                        </div>
                    </div>
                    <p className="text-sm text-foreground/60">Probability Score</p>
                </div>

                {/* Model Confidence */}
                <div className="space-y-4">
                    <div>
                        <div className="flex justify-between text-sm mb-2">
                            <span className="text-foreground/70">Model Confidence</span>
                            <span className="font-semibold text-foreground">{model.confidence.toFixed(1)}%</span>
                        </div>
                        <ProgressBar
                            value={model.confidence}
                            color={model.confidence >= 80 ? 'green' : 'cyan'}
                            size="md"
                        />
                    </div>

                    <div>
                        <div className="flex justify-between text-sm mb-2">
                            <span className="text-foreground/70">High Precision</span>
                            <span className="font-semibold text-foreground">{model.precision}%</span>
                        </div>
                        <ProgressBar
                            value={model.precision}
                            color={model.precision >= 80 ? 'green' : 'orange'}
                            size="md"
                        />
                    </div>
                </div>

                {/* Description */}
                <div className="mt-4">
                    <p className="text-xs text-foreground/60">
                        {model.description}
                    </p>
                </div>
            </CardContent>
        </Card>
    );
}
