'use client';

import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/Card';
import { ProgressBar } from '@/components/ui/ProgressBar';
import { ResourceDeployment } from '@/types';
import { Button } from '@/components/ui/Button';
import { cn } from '@/lib/utils';

interface ResourceDeploymentPanelProps {
    resources: ResourceDeployment[];
}

export function ResourceDeploymentPanel({ resources }: ResourceDeploymentPanelProps) {
    const getUtilizationColor = (utilization: number): 'blue' | 'green' | 'orange' | 'red' | 'cyan' => {
        if (utilization >= 80) return 'red';
        if (utilization >= 60) return 'orange';
        if (utilization >= 40) return 'cyan'; // Mapped to violet in ProgressBar
        return 'green';
    };

    return (
        <Card className="h-full">
            <CardHeader>
                <div className="flex items-center justify-between">
                    <div>
                        <CardTitle>Resource Allocation</CardTitle>
                        <p className="text-[10px] font-bold uppercase tracking-wider text-foreground/40 mt-1">Live Asset Tracking</p>
                    </div>
                    <Button variant="ghost" size="sm" className="text-[10px] font-bold uppercase tracking-widest text-indigo-400">Detailed Analytics</Button>
                </div>
            </CardHeader>
            <CardContent>
                <div className="space-y-6">
                    {resources.map((resource, index) => (
                        <div key={index} className="group">
                            <div className="flex items-center justify-between mb-2">
                                <span className="text-sm font-bold text-foreground group-hover:text-indigo-300 transition-colors">
                                    {resource.name}
                                </span>
                                <span className="text-[10px] font-bold text-foreground/60 uppercase tracking-widest">
                                    {resource.active} / {resource.total} <span className="text-indigo-500/60">Deployed</span>
                                </span>
                            </div>
                            <ProgressBar
                                value={resource.active}
                                max={resource.total}
                                color={getUtilizationColor(resource.utilization)}
                                size="md"
                            />
                            <div className="flex justify-between items-center mt-2 px-1">
                                <div className="flex gap-1">
                                    {[1, 2, 3, 4, 5].map((i) => (
                                        <div key={i} className={cn("w-1 h-1 rounded-full", i <= (resource.utilization / 20) ? "bg-indigo-500/40" : "bg-navy-800")} />
                                    ))}
                                </div>
                                <span className="text-[10px] font-bold text-foreground/40 uppercase tracking-widest">
                                    {resource.utilization}% <span className="opacity-50">Load</span>
                                </span>
                            </div>
                        </div>
                    ))}
                </div>
            </CardContent>
        </Card>
    );
}
