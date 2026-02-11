'use client';

import { Card } from '@/components/ui/Card';
import { cn } from '@/lib/utils';
import { Activity, AlertTriangle, BarChart3, ChevronRight, Info, Zap } from 'lucide-react';
import { PieChart, Pie, Cell, ResponsiveContainer } from 'recharts';

interface AdvancedDashboardProps {
    currentTime: number;
    rainfall: number;
    isPlaying: boolean;
    onPlayPause: () => void;
}

export function AdvancedDashboard({ currentTime, rainfall, isPlaying, onPlayPause }: AdvancedDashboardProps) {
    // Derived dynamic values
    const floodRisk = Math.min(100, Math.floor((currentTime / 72) * 85) + (currentTime % 5));
    const landslideRisk = Math.min(100, 10 + Math.floor((currentTime / 72) * 70) + (currentTime % 3));
    const confidence = 95 - (currentTime % 10);
    const gravity = (1.08 + Math.sin(currentTime / 5) * 0.05).toFixed(2);
    const lift = (currentTime > 40 ? (currentTime - 40) * 0.2 : 0).toFixed(1);
    const energy = (22.5 + (currentTime % 15)).toFixed(1);

    const logs = [
        `T+${currentTime}h: Analysis pipeline initialized`,
        currentTime > 10 ? `T+${currentTime - 5}h: Rainfall threshold exceeded in Tehri block` : null,
        currentTime > 25 ? `T+${currentTime - 10}h: Slope stability warning in Sector G03` : null,
        currentTime > 45 ? `T+${currentTime - 5}h: CRITICAL: Water level rising in downstream cells` : null,
        currentTime > 60 ? `T+${currentTime}h: Deployment of Anti-Gravity Module successful` : null,
    ].filter(Boolean).reverse();
    return (
        <div className="p-4 space-y-6 flex flex-col min-h-full">
            {/* Alert Decision */}
            <div className="flex justify-between items-center pb-4 border-b border-white/5">
                <span className="text-xs font-bold uppercase tracking-widest text-foreground/40">Alert Decision</span>
                <span className="text-xs font-bold text-yellow-500 uppercase">Watch</span>
            </div>

            {/* False Alarm Suppression */}
            <div className="space-y-2">
                <div className="flex justify-between text-[10px] uppercase font-bold text-foreground/40">
                    <span>False Alarm Suppression</span>
                    <span className="text-indigo-400">Trust Engine</span>
                </div>
                <div className="p-2 bg-indigo-500/5 rounded border border-indigo-500/10 flex items-center gap-3">
                    <Info className="w-5 h-5 text-indigo-400 opacity-50" />
                    <p className="text-[9px] text-foreground/60 leading-tight">
                        4 alert(s) suppressed due to low confidence or terrain mismatch.
                    </p>
                </div>
            </div>

            {/* Grid Metadata */}
            <div className="space-y-4">
                <div className="flex justify-between items-center text-[10px] uppercase font-bold text-foreground/40">
                    <span>Grid Metadata</span>
                    <span className="text-blue-400">Tehri Garhwal, UK</span>
                </div>
                <div className="grid grid-cols-2 gap-4 text-[10px]">
                    <div>
                        <div className="text-foreground/30">BOUNDING BOX</div>
                        <div className="font-mono text-cyan-400">30.30°N - 30.45°N</div>
                        <div className="font-mono text-cyan-400">78.40°E - 78.55°E</div>
                    </div>
                    <div>
                        <div className="text-foreground/30">GRID SIZE</div>
                        <div className="font-mono text-cyan-400">10km x 10km (100 cells)</div>
                    </div>
                </div>
            </div>

            {/* Cell Analysis */}
            <div className="space-y-4">
                <div className="flex justify-between items-center text-[10px] uppercase font-bold text-foreground/40">
                    <span>Cell Analysis</span>
                    <span className="text-purple-400">G01</span>
                </div>
                <div className="flex justify-between">
                    <Donut value={floodRisk} color={floodRisk > 70 ? "#ef4444" : "#3b82f6"} label="Flood Risk" />
                    <Donut value={landslideRisk} color={landslideRisk > 60 ? "#f59e0b" : "#fbbf24"} label="Landslide Risk" />
                    <Donut value={confidence} color="#a855f7" label="Confidence" />
                </div>

                {/* START SIMULATION BUTTON */}
                <button
                    onClick={onPlayPause}
                    className={cn(
                        "w-full py-2 rounded text-xs font-black uppercase tracking-widest transition-all",
                        isPlaying
                            ? "bg-rose-500/20 text-rose-500 border border-rose-500/50"
                            : "bg-cyan-500 text-black border border-cyan-400 shadow-[0_0_15px_rgba(34,211,238,0.4)]"
                    )}
                >
                    {isPlaying ? "Stop Simulation" : "Start Simulation"}
                </button>

                <div className={cn(
                    "py-1 rounded text-center text-[10px] font-bold uppercase border transition-colors",
                    floodRisk > 70 ? "bg-red-500/10 border-red-500/30 text-red-500" : "bg-yellow-500/10 border-yellow-500/20 text-yellow-500"
                )}>
                    Alert Level: {floodRisk > 70 ? "Critical" : "Watch"}
                </div>
                {/* Mini Graph Line */}
                <div className="h-4 flex items-end gap-0.5 opacity-50">
                    {[2, 5, 8, 4, 3, 6, 9, 7, 5, 4, 6, 8, 10, 6, 4, 3, 5, 7, 9, 11, 13, 9, 7, 5, 6, 8, 10, 12, 14, 10, 8, 6, 7].map((h, i) => (
                        <div key={i} className="flex-1 bg-cyan-400/30" style={{ height: `${h * 6}%` }}></div>
                    ))}
                </div>
            </div>

            {/* Pipeline Decision Log */}
            <div className="space-y-3 flex-1">
                <div className="flex justify-between items-center text-[10px] uppercase font-bold text-foreground/40">
                    <span>Pipeline Decision Log</span>
                    <span className="text-[9px] text-purple-400 font-mono">{logs.length} events</span>
                </div>
                <div className="space-y-2 max-h-[120px] overflow-y-auto pr-1 font-mono text-[9px] text-foreground/50">
                    {logs.map((log, i) => (
                        <div key={i} className={cn("flex gap-2 p-1.5", i === 0 && "bg-rose-500/5 border-l border-rose-500/50")}>
                            <span className={cn(i === 0 ? "text-rose-400" : "text-foreground/20")}>
                                {i === 0 ? '▶' : '|'}
                            </span>
                            <span>{log}</span>
                        </div>
                    ))}
                </div>
            </div>

            {/* Hazard Intelligence Module */}
            <div className="p-4 bg-gradient-to-br from-indigo-900/40 to-blue-900/40 rounded-xl border border-white/10 relative overflow-hidden group">
                <div className="absolute inset-0 bg-[url('/grid-pattern.png')] opacity-10 pointer-events-none"></div>
                <div className="flex justify-between items-center mb-4">
                    <h4 className="flex items-center gap-2 text-[10px] font-black uppercase tracking-widest text-white">
                        <Activity className="w-3 h-3 text-indigo-400 animate-pulse" />
                        Hazard Intelligence Module
                    </h4>
                    <div className="w-6 h-3 bg-indigo-500 rounded-full relative p-0.5 cursor-pointer">
                        <div className={cn("w-2 h-2 bg-white rounded-full transition-all", isPlaying ? "ml-auto" : "ml-0")}></div>
                    </div>
                </div>

                <div className="grid grid-cols-3 gap-2 text-center">
                    <div className="space-y-1">
                        <div className="text-lg font-black font-mono text-indigo-400">{gravity}</div>
                        <div className="text-[8px] text-foreground/40 uppercase font-bold">Terrain Risk (G)</div>
                        <div className="w-full h-0.5 bg-indigo-500/20 rounded-full overflow-hidden">
                            <div className="h-full bg-indigo-500 transition-all duration-300" style={{ width: `${(parseFloat(gravity) / 2) * 100}%` }}></div>
                        </div>
                    </div>
                    <div className="space-y-1">
                        <div className="text-lg font-black font-mono text-cyan-400">{lift}</div>
                        <div className="text-[8px] text-foreground/40 uppercase font-bold">Water Flux (M/S)</div>
                        <div className="w-full h-0.5 bg-cyan-500/20 rounded-full overflow-hidden">
                            <div className="h-full bg-cyan-500 transition-all duration-300" style={{ width: `${(parseFloat(lift) / 10) * 100}%` }}></div>
                        </div>
                    </div>
                    <div className="space-y-1">
                        <div className="text-lg font-black font-mono text-blue-400">{energy}</div>
                        <div className="text-[8px] text-foreground/40 uppercase font-bold">Flow Power (KW)</div>
                        <div className="w-full h-0.5 bg-blue-500/20 rounded-full overflow-hidden">
                            <div className="h-full bg-blue-500 transition-all duration-300" style={{ width: `${(parseFloat(energy) / 40) * 100}%` }}></div>
                        </div>
                    </div>
                </div>
            </div>
            {/* Particle Effect Mockup */}
            <div className="mt-4 flex justify-around opacity-30">
                {[1, 2, 3, 4, 5].map(i => (
                    <div key={i} className={`w-0.5 h-${i * 2} bg-indigo-400 animate-bounce`} style={{ animationDelay: `${i * 100}ms` }}></div>
                ))}
            </div>

            {/* Evaluation Summary */}
            <div className="pt-4 border-t border-white/5">
                <div className="flex justify-between items-center text-[10px] uppercase font-bold text-foreground/40 mb-4">
                    <span>Evaluation Summary</span>
                    <span className="text-indigo-400">Final Output</span>
                </div>
                <div className="grid grid-cols-2 gap-y-4">
                    <div>
                        <div className="text-[9px] text-foreground/30 uppercase font-bold tracking-tighter">Max Flood Risk</div>
                        <div className="text-xl font-bold font-mono text-blue-500">{floodRisk}%</div>
                    </div>
                    <div>
                        <div className="text-[9px] text-foreground/30 uppercase font-bold tracking-tighter">Max Landslide Risk</div>
                        <div className="text-xl font-bold font-mono text-orange-400">{landslideRisk}%</div>
                    </div>
                    <div>
                        <div className="text-[9px] text-foreground/30 uppercase font-bold tracking-tighter">Confidence</div>
                        <div className="text-lg font-bold font-mono text-purple-400">{confidence}%</div>
                    </div>
                    <div>
                        <div className="text-[9px] text-foreground/30 uppercase font-bold tracking-tighter">Highest Risk Cell</div>
                        <div className="text-lg font-bold font-mono text-white">G{Math.floor(currentTime / 3)}</div>
                    </div>
                </div>
            </div>
        </div>
    );
}

function Donut({ value, color, label }: { value: number, color: string, label: string }) {
    const data = [{ value }, { value: 100 - value }];
    return (
        <div className="flex flex-col items-center">
            <div className="w-14 h-14 relative">
                <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                        <Pie
                            data={data}
                            cx="50%"
                            cy="50%"
                            innerRadius={20}
                            outerRadius={24}
                            startAngle={90}
                            endAngle={-270}
                            dataKey="value"
                            stroke="none"
                        >
                            <Cell fill={color} />
                            <Cell fill="rgba(255,255,255,0.05)" />
                        </Pie>
                    </PieChart>
                </ResponsiveContainer>
                <div className="absolute inset-0 flex items-center justify-center text-[10px] font-black">{value}%</div>
            </div>
            <span className="text-[8px] font-black uppercase text-foreground/40 mt-1">{label}</span>
        </div>
    );
}
