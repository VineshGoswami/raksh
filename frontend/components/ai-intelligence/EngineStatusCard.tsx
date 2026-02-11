import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { Activity, Cpu, GitGraph, Layers, Zap } from "lucide-react";

interface EngineMetrics {
    [key: string]: string | number;
}

interface EngineStatusProps {
    name: string;
    status: string;
    metrics: EngineMetrics;
    last_update: string;
}

export function EngineStatusCard({ name, status, metrics }: EngineStatusProps) {
    // Select icon based on engine name
    const getIcon = () => {
        if (name.includes("Forecast")) return <Activity className="w-5 h-5 text-blue-400" />;
        if (name.includes("False Positive")) return <Zap className="w-5 h-5 text-yellow-400" />;
        if (name.includes("LiDAR")) return <Layers className="w-5 h-5 text-purple-400" />;
        if (name.includes("Route")) return <GitGraph className="w-5 h-5 text-green-400" />;
        return <Cpu className="w-5 h-5 text-gray-400" />;
    };

    return (
        <Card className="bg-navy-900/50 border-blue-500/20 backdrop-blur-sm hover:bg-navy-800/50 transition-colors">
            <CardHeader className="pb-2">
                <div className="flex justify-between items-start">
                    <div className="flex items-center gap-2">
                        <div className="p-2 bg-navy-800 rounded-lg border border-blue-500/10">
                            {getIcon()}
                        </div>
                        <div>
                            <CardTitle className="text-sm font-medium text-blue-100">{name}</CardTitle>
                            <div className="flex items-center gap-2 mt-1">
                                <span className="relative flex h-2 w-2">
                                    <span className={`animate-ping absolute inline-flex h-full w-full rounded-full opacity-75 ${status === 'Active' ? 'bg-green-400' : 'bg-yellow-400'}`}></span>
                                    <span className={`relative inline-flex rounded-full h-2 w-2 ${status === 'Active' ? 'bg-green-500' : 'bg-yellow-500'}`}></span>
                                </span>
                                <span className="text-xs text-muted-foreground">{status}</span>
                            </div>
                        </div>
                    </div>
                </div>
            </CardHeader>
            <CardContent>
                <div className="grid grid-cols-2 gap-2 mt-2">
                    {metrics && Object.entries(metrics).map(([key, value]) => (
                        <div key={key} className="bg-navy-950/50 p-2 rounded border border-white/5">
                            <p className="text-[10px] uppercase tracking-wider text-muted-foreground mb-1">
                                {key.replace(/_/g, ' ')}
                            </p>
                            <p className="text-sm font-mono font-bold text-blue-200 truncate" title={String(value)}>
                                {value}
                            </p>
                        </div>
                    ))}
                </div>
            </CardContent>
        </Card>
    );
}
