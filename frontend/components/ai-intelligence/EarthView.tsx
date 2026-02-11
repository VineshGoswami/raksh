'use client';

import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Maximize2 } from 'lucide-react';

export function EarthView() {
    return (
        <Card className="h-[400px] relative overflow-hidden">
            <CardHeader>
                <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                        <div className="bg-blue-500/20 p-2 rounded-xl backdrop-blur-md">
                            <Maximize2 className="w-4 h-4 text-blue-400" />
                        </div>
                        <div>
                            <CardTitle className="text-lg font-bold tracking-tight">Neural Terrain Mapping</CardTitle>
                            <p className="text-xs text-foreground/60">
                                Visualizing real-time telemetry from affected regions.
                            </p>
                        </div>
                    </div>
                    <Button variant="outline" className="rounded-xl border-white/10 bg-white/5 hover:bg-white/10">
                        <Maximize2 className="w-4 h-4 mr-2" />
                        Live Dynamic View
                    </Button>
                </div>
            </CardHeader>

            <CardContent className="h-full">
                <div className="relative w-full h-full bg-gradient-to-b from-navy-950 to-blue-950 rounded-lg flex items-center justify-center">
                    {/* Placeholder for Earth visualization */}
                    <div className="relative">
                        <div className="w-64 h-64 rounded-full bg-gradient-to-br from-blue-500/20 to-green-500/20 border-2 border-blue-500/30 flex items-center justify-center">
                            <div className="w-48 h-48 rounded-full bg-gradient-to-br from-blue-600/30 to-green-600/30 border border-blue-400/40 flex items-center justify-center">
                                <div className="text-center">
                                    <p className="text-sm text-blue-400 font-semibold">🌍</p>
                                    <p className="text-xs text-foreground/60 mt-2">Satellite View</p>
                                    <p className="text-xs text-foreground/40">Tehri Region</p>
                                </div>
                            </div>
                        </div>
                        {/* Pulsing markers */}
                        <div className="absolute top-1/4 right-1/4 w-4 h-4 bg-red-500 rounded-full animate-ping"></div>
                        <div className="absolute top-1/4 right-1/4 w-4 h-4 bg-red-500 rounded-full"></div>
                    </div>

                    {/* Legend */}
                    <div className="absolute bottom-4 left-4 bg-navy-900/90 backdrop-blur-sm rounded-lg p-3">
                        <p className="text-xs font-semibold text-foreground mb-2">🔴 LIVE ALERTS</p>
                        <p className="text-xs text-foreground/60">Station Delta-9 reporting</p>
                    </div>
                </div>
            </CardContent>
        </Card>
    );
}
