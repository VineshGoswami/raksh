'use client';

import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/Card';
import { LineChart, Line, AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';

interface RainfallTrendChartProps {
    data: Array<{ time: string; intensity: number }>;
}

export function RainfallTrendChart({ data }: RainfallTrendChartProps) {
    return (
        <Card>
            <CardHeader>
                <div className="flex items-center justify-between">
                    <div>
                        <div className="flex items-center gap-2">
                            <CardTitle>Rainfall Trend</CardTitle>
                            <span className="flex h-2 w-2 relative">
                                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-sky-400 opacity-75"></span>
                                <span className="relative inline-flex rounded-full h-2 w-2 bg-sky-500"></span>
                            </span>
                            <span className="text-[10px] font-bold text-sky-400 tracking-widest uppercase">LIVE</span>
                        </div>
                        <p className="text-sm text-foreground/60 mt-1">
                            Real-time precipitation in Tehri Catchment
                        </p>
                    </div>
                    <div className="flex gap-2">
                        <button className="px-3 py-1 text-[10px] items-center flex font-bold uppercase tracking-wider bg-indigo-600/20 text-indigo-400 border border-indigo-500/30 rounded-lg">
                            Tehri Dam Catchment
                        </button>
                        <button className="px-3 py-1 text-[10px] items-center flex font-bold uppercase tracking-wider bg-navy-800/50 text-foreground/40 border border-navy-700/50 rounded-lg hover:text-foreground/70 transition-colors">
                            Bhagirathi Basin
                        </button>
                    </div>
                </div>
            </CardHeader>
            <CardContent>
                <div className="h-[200px] w-full mt-4">
                    <ResponsiveContainer width="100%" height="100%">
                        <AreaChart data={data}>
                            <defs>
                                <linearGradient id="rainfallGradient" x1="0" y1="0" x2="0" y2="1">
                                    <stop offset="5%" stopColor="#8b5cf6" stopOpacity={0.4} />
                                    <stop offset="95%" stopColor="#8b5cf6" stopOpacity={0} />
                                </linearGradient>
                            </defs>
                            <CartesianGrid strokeDasharray="3 3" stroke="#1e2145" vertical={false} />
                            <XAxis
                                dataKey="time"
                                stroke="#475569"
                                axisLine={false}
                                tickLine={false}
                                style={{ fontSize: '10px' }}
                            />
                            <YAxis
                                stroke="#475569"
                                axisLine={false}
                                tickLine={false}
                                style={{ fontSize: '10px' }}
                            />
                            <Tooltip
                                contentStyle={{
                                    backgroundColor: 'rgba(8, 10, 26, 0.9)',
                                    border: '1px solid rgba(139, 92, 246, 0.2)',
                                    borderRadius: '8px',
                                    color: '#f8fafc',
                                    backdropFilter: 'blur(8px)'
                                }}
                            />
                            <Area
                                type="monotone"
                                dataKey="intensity"
                                stroke="#8b5cf6"
                                strokeWidth={3}
                                fill="url(#rainfallGradient)"
                                animationDuration={2000}
                            />
                        </AreaChart>
                    </ResponsiveContainer>
                </div>
            </CardContent>
        </Card>
    );
}
