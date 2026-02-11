'use client';

import { Card } from '@/components/ui/Card';
import { cn } from '@/lib/utils';
import { PieChart, Pie, Cell, ResponsiveContainer } from 'recharts';

// --- Grid Metadata ---
export function GridMetadata({ bbox, gridSize }: { bbox: string, gridSize: string }) {
    return (
        <Card className="p-3 bg-navy-900/50 border-white/10">
            <h4 className="text-xs font-bold text-foreground/70 uppercase mb-2">Grid Metadata</h4>
            <div className="grid grid-cols-2 gap-2 text-[10px]">
                <div>
                    <div className="text-foreground/40">BOUNDING BOX</div>
                    <div className="font-mono text-cyan-400">{bbox}</div>
                </div>
                <div>
                    <div className="text-foreground/40">GRID SIZE</div>
                    <div className="font-mono text-cyan-400">{gridSize}</div>
                </div>
            </div>
            <div className="absolute top-2 right-2 text-[8px] px-1 bg-cyan-900/50 text-cyan-300 rounded border border-cyan-700/50">Mandi, HP</div>
        </Card>
    );
}

// --- Cell Analysis (Donut Charts) ---
const Donut = ({ value, color, label }: { value: number, color: string, label: string }) => {
    const data = [{ value: value }, { value: 100 - value }];

    return (
        <div className="flex flex-col items-center">
            <div className="w-16 h-16 relative">
                <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                        <Pie
                            data={data}
                            cx="50%"
                            cy="50%"
                            innerRadius={22}
                            outerRadius={28}
                            startAngle={90}
                            endAngle={-270}
                            dataKey="value"
                            stroke="none"
                        >
                            <Cell fill={color} />
                            <Cell fill="#1e293b" />
                        </Pie>
                    </PieChart>
                </ResponsiveContainer>
                <div className="absolute inset-0 flex items-center justify-center text-xs font-bold text-white">
                    {value}%
                </div>
            </div>
            <div className="text-[9px] uppercase font-bold text-foreground/50 mt-1">{label}</div>
        </div>
    );
};

export function CellAnalysis({ floodRisk, landslideRisk, confidence }: { floodRisk: number, landslideRisk: number, confidence: number }) {
    return (
        <Card className="p-3 bg-navy-900/50 border-white/10">
            <div className="flex justify-between items-center mb-2">
                <h4 className="text-xs font-bold text-foreground/70 uppercase">Cell Analysis</h4>
                <span className="text-[9px] bg-navy-800 text-foreground/40 px-1 rounded">G20</span>
            </div>

            <div className="flex justify-between px-2">
                <Donut value={floodRisk} color="#3b82f6" label="Flood Risk" />
                <Donut value={landslideRisk} color="#f59e0b" label="Landslide Risk" />
                <Donut value={confidence} color="#a855f7" label="Confidence" />
            </div>

            <div className="mt-3 text-center">
                <div className="text-[10px] text-yellow-500 font-bold bg-yellow-500/10 py-1 rounded border border-yellow-500/20">
                    Alert Level: WATCH
                </div>
            </div>
        </Card>
    );
}

// --- Pipeline Decision Log ---
export function PipelineDecisionLog({ logs }: { logs: string[] }) {
    return (
        <Card className="p-3 bg-navy-900/50 border-white/10 flex-1 min-h-0 flex flex-col">
            <div className="flex justify-between items-center mb-2">
                <h4 className="text-xs font-bold text-foreground/70 uppercase">Pipeline Decision Log</h4>
                <span className="text-[9px] text-cyan-400 bg-cyan-900/20 px-2 rounded-full">{logs.length} events</span>
            </div>

            <div className="flex-1 overflow-y-auto space-y-2 pr-1 font-mono text-[10px]">
                {logs.length === 0 ? (
                    <div className="text-foreground/30 italic">No events logged...</div>
                ) : logs.map((log, i) => (
                    <div key={i} className="flex gap-2 p-1.5 rounded bg-black/20 border-l-2 border-l-rose-500">
                        <span className="text-rose-400">{log.split(':')[0]}</span>
                        <span className="text-foreground/70">{log.split(':')[1]}</span>
                    </div>
                ))}
            </div>
        </Card>
    );
}

// --- Evaluation Summary ---
export function EvaluationSummary({ stats }: { stats: any }) {
    if (!stats) return null;

    return (
        <Card className="p-3 bg-navy-900/50 border-white/10">
            <div className="flex justify-between items-center mb-3">
                <h4 className="text-xs font-bold text-foreground/70 uppercase">Evaluation Summary</h4>
                <span className="text-[9px] text-indigo-400 bg-indigo-900/20 px-2 rounded-full">Final Output</span>
            </div>

            <div className="grid grid-cols-2 gap-4 mb-3">
                <div>
                    <div className="text-[9px] text-foreground/40 uppercase font-bold">Max Flood Risk</div>
                    <div className="text-xl font-mono text-blue-500">{stats.max_flood_risk}</div>
                </div>
                <div>
                    <div className="text-[9px] text-foreground/40 uppercase font-bold">Max Landslide Risk</div>
                    <div className="text-xl font-mono text-orange-500">{stats.max_landslide_risk}</div>
                </div>
                <div>
                    <div className="text-[9px] text-foreground/40 uppercase font-bold">Confidence</div>
                    <div className="text-lg font-mono text-purple-400">{stats.confidence}</div>
                </div>
                <div>
                    <div className="text-[9px] text-foreground/40 uppercase font-bold">Highest Risk Cell</div>
                    <div className="text-lg font-mono text-white">{stats.highest_risk_cell}</div>
                </div>
            </div>

            <div className="bg-yellow-500/10 border border-yellow-500/30 p-2 rounded text-center">
                <div className="text-xs font-bold text-yellow-500 flex items-center justify-center gap-2">
                    <span className="w-2 h-2 bg-yellow-500 rounded-full animate-pulse"></span>
                    WATCH
                </div>
            </div>
            <div className="flex justify-between mt-2 text-[9px] font-mono">
                <span className="text-green-500">None: 16</span>
                <span className="text-yellow-500">Watch: 9</span>
                <span className="text-orange-500">Warning: 0</span>
                <span className="text-red-500">Emergency: 0</span>
            </div>
        </Card>
    );
}
