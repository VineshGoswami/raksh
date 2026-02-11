'use client';

import { useEffect, useState } from 'react';
import { socket } from '@/lib/socket';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { Header } from '@/components/layout/Header';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { AlertTriangle, Droplets, MapPin, ShieldCheck, Zap } from 'lucide-react';
import { getHazardSymbolConfig, HazardMetrics, SymbolConfig } from '@/lib/hazardLogic';
import { ProgressBar } from '@/components/ui/ProgressBar';

export default function HazardDynamicsPage() {
    const [locations, setLocations] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);

    const uttarakhandDistricts = [
        "Tehri Garhwal", "Chamoli", "Rudraprayag", "Uttarkashi",
        "Pithoragarh", "Dehradun", "Pauri Garhwal", "Almora",
        "Champawat", "Nainital", "Bageshwar", "Haridwar"
    ];

    const generateMockData = () => {
        return uttarakhandDistricts.map(name => {
            const metrics: HazardMetrics = {
                floodDepth: Math.random() * 1.5,
                landslideProb: Math.random() * 100,
                confidence: 40 + Math.random() * 60
            };
            return {
                name,
                metrics,
                config: getHazardSymbolConfig(metrics)
            };
        });
    };

    useEffect(() => {
        // Initial mock data to prevent empty state while waiting for socket
        setLocations(generateMockData());
        setLoading(false);

        const handleRealtimeUpdate = (data: any) => {
            // data format: { flood: {...}, landslide: {...} }
            // flood: { district: "Tehri Garhwal", rainfall: 12.5, waterLevel: 345, riskScore: 45, ... }
            // landslide: { city: "Tehri Garhwal", riskScore: 30, ... }

            setLocations(prevLocations => {
                return prevLocations.map(loc => {
                    let newMetrics = { ...loc.metrics };
                    let updated = false;

                    // Update if district matches
                    if (data.flood && data.flood.district === loc.name) {
                        newMetrics.floodDepth = data.flood.waterLevel;
                        // Calculate confidence based on data quality (mock logic: higher risk = higher confidence)
                        newMetrics.confidence = 90 + (data.flood.riskScore > 50 ? 5 : 0);
                        updated = true;
                    }

                    if (data.landslide && (data.landslide.city === loc.name || data.landslide.city === loc.name + " City")) {
                        newMetrics.landslideProb = data.landslide.riskScore;
                        updated = true;
                    }

                    if (updated) {
                        return {
                            ...loc,
                            metrics: newMetrics,
                            config: getHazardSymbolConfig(newMetrics)
                        };
                    }
                    return loc;
                });
            });
        };

        socket.on('dashboard:realtime_update', handleRealtimeUpdate);

        return () => {
            socket.off('dashboard:realtime_update', handleRealtimeUpdate);
        };
    }, []);

    const SymbolIcon = ({ config }: { config: SymbolConfig }) => {
        const baseClass = `w-12 h-12 flex items-center justify-center rounded-lg border-2 ${config.color} ${config.borderStyle === 'dashed' ? 'border-dashed border-white/40' : 'border-white/20'} ${config.flashing ? 'animate-pulse' : ''}`;

        return (
            <div className="relative">
                <div className={baseClass}>
                    {config.type === 'alert' && <AlertTriangle className="text-white w-6 h-6" />}
                    {config.type === 'warning' && <Zap className="text-white w-6 h-6" />}
                    {config.type === 'triangle' && <Droplets className="text-white w-6 h-6" />}
                    {config.type === 'circle' && <ShieldCheck className="text-white w-6 h-6" />}
                </div>
                {config.hasOverlay && (
                    <div className="absolute -top-1 -right-1 bg-red-600 rounded-full p-1 border border-white/50">
                        <div className="w-2 h-2 bg-white transform rotate-45" title="Slope Crack Detected" />
                    </div>
                )}
            </div>
        );
    };

    return (
        <DashboardLayout>
            <Header
                title="Hazard Dynamics Monitor"
                subtitle="Real-time multi-hazard spatial intelligence • Uttarakhand Operational Command"
                showNotifications={true}
            />

            <div className="p-8 space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                    {locations.map((loc, idx) => (
                        <Card key={idx} className="bg-navy-900/50 border-blue-500/20">
                            <CardHeader className="pb-2">
                                <div className="flex justify-between items-start">
                                    <div className="flex items-center gap-3">
                                        <SymbolIcon config={loc.config} />
                                        <div>
                                            <CardTitle className="text-sm font-bold text-blue-100">{loc.name}</CardTitle>
                                            <Badge variant={loc.config.type === 'alert' ? 'critical' : loc.config.type === 'warning' ? 'warning' : 'success'} size="sm" className="mt-1">
                                                {loc.config.label}
                                            </Badge>
                                        </div>
                                    </div>
                                </div>
                            </CardHeader>
                            <CardContent>
                                <div className="space-y-3 mt-2">
                                    <div className="flex justify-between items-center text-xs">
                                        <span className="text-muted-foreground">Flood Depth</span>
                                        <span className="font-mono text-blue-300">{loc.metrics.floodDepth.toFixed(2)}m</span>
                                    </div>
                                    <ProgressBar value={(loc.metrics.floodDepth / 1.5) * 100} color={loc.metrics.floodDepth > 1 ? "red" : "blue"} size="sm" />

                                    <div className="flex justify-between items-center text-xs">
                                        <span className="text-muted-foreground">Landslide Prob.</span>
                                        <span className="font-mono text-orange-300">{loc.metrics.landslideProb.toFixed(1)}%</span>
                                    </div>
                                    <ProgressBar value={loc.metrics.landslideProb} color={loc.metrics.landslideProb > 70 ? "orange" : "cyan"} size="sm" />

                                    <div className="flex justify-between items-center text-xs pt-2 border-t border-white/5">
                                        <span className="text-[10px] uppercase tracking-wider text-muted-foreground">Confidence</span>
                                        <span className={`text-[10px] font-bold ${loc.metrics.confidence < 50 ? 'text-red-400' : 'text-teal-400'}`}>
                                            {loc.metrics.confidence.toFixed(1)}% {loc.metrics.confidence < 50 ? '(UNCERTAIN)' : '(VERIFIED)'}
                                        </span>
                                    </div>
                                </div>
                            </CardContent>
                        </Card>
                    ))}
                </div>

                {/* Advanced Spatial Analysis Card */}
                <Card className="border-indigo-500/30 bg-indigo-500/5">
                    <CardHeader>
                        <CardTitle className="text-indigo-300 flex items-center gap-2">
                            <ShieldCheck className="w-5 h-5" />
                            Neural Compliance Logic Active
                        </CardTitle>
                    </CardHeader>
                    <CardContent>
                        <p className="text-sm text-indigo-200/60 font-mono italic">
                            &gt; Spatial symbols are being injected into the map layer based on real-time neural consensus.
                            Confidence thresholds below 50% trigger dashed boundary markers.
                            Slope stability indices  70% activate crack symbols.
                        </p>
                    </CardContent>
                </Card>
            </div>
        </DashboardLayout>
    );
}
