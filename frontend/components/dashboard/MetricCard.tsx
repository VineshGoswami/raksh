import { Card, CardContent } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { cn } from '@/lib/utils';
import { ReactNode } from 'react';
import { TrendingUp, TrendingDown } from 'lucide-react';

interface MetricCardProps {
    title: string;
    value: string | number;
    unit?: string;
    subtitle?: string;
    icon?: ReactNode;
    badge?: {
        text: string;
        variant: 'critical' | 'warning' | 'info' | 'success';
    };
    trend?: {
        value: number;
        label: string;
    };
    chart?: ReactNode;
    color?: 'blue' | 'red' | 'orange' | 'green' | 'cyan';
}

export function MetricCard({
    title,
    value,
    unit,
    subtitle,
    icon,
    badge,
    trend,
    chart,
    color = 'blue',
}: MetricCardProps) {
    const iconColors = {
        blue: 'bg-indigo-500/10 text-indigo-500',
        red: 'bg-rose-500/10 text-rose-500',
        orange: 'bg-amber-500/10 text-amber-500',
        green: 'bg-emerald-500/10 text-emerald-500',
        cyan: 'bg-violet-500/10 text-violet-500',
        purple: 'bg-purple-500/10 text-purple-500',
    };

    return (
        <Card className="relative overflow-hidden">
            <CardContent>
                <div className="flex items-start justify-between mb-4">
                    <div className="flex items-center gap-3">
                        {icon && (
                            <div className={cn('w-10 h-10 rounded-lg flex items-center justify-center', iconColors[color])}>
                                {icon}
                            </div>
                        )}
                        <div>
                            <h3 className="text-sm font-medium text-foreground/70">{title}</h3>
                            {subtitle && (
                                <p className="text-xs text-foreground/50 mt-0.5">{subtitle}</p>
                            )}
                        </div>
                    </div>
                    {badge && (
                        <Badge variant={badge.variant} size="sm">
                            {badge.text}
                        </Badge>
                    )}
                </div>

                <div className="flex items-baseline gap-2 mb-2">
                    <span className="text-3xl font-bold text-foreground">{value}</span>
                    {unit && (
                        <span className="text-lg text-foreground/60">{unit}</span>
                    )}
                </div>

                {trend && (
                    <div className="flex items-center gap-1 text-sm">
                        {trend.value > 0 ? (
                            <TrendingUp className="w-4 h-4 text-rose-500" />
                        ) : (
                            <TrendingDown className="w-4 h-4 text-emerald-500" />
                        )}
                        <span className={trend.value > 0 ? 'text-rose-500' : 'text-emerald-500'}>
                            {Math.abs(trend.value)}%
                        </span>
                        <span className="text-foreground/60">{trend.label}</span>
                    </div>
                )}

                {chart && (
                    <div className="mt-4">
                        {chart}
                    </div>
                )}
            </CardContent>
        </Card>
    );
}
