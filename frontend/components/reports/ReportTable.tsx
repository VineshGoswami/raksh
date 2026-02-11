'use client';

import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { MoreHorizontal, ExternalLink, ShieldAlert } from 'lucide-react';

export function ReportTable() {
    const mockData = [
        { id: 'RD-01', location: 'Chamba Block', type: 'Landslide', riskScore: 0.92, status: 'Critical', date: '2024-05-12' },
        { id: 'RD-02', location: 'New Tehri Zone', type: 'Flood', riskScore: 0.85, status: 'Active', date: '2024-05-11' },
        { id: 'RD-03', location: 'Pratapnagar', type: 'Soil Erosion', riskScore: 0.64, status: 'Monitoring', date: '2024-05-10' },
        { id: 'RD-04', location: 'Narendra Nagar', type: 'Flood', riskScore: 0.42, status: 'Stable', date: '2024-05-10' },
        { id: 'RD-05', location: 'Ghansali', type: 'Landslide', riskScore: 0.12, status: 'Safe', date: '2024-05-09' },
    ];

    return (
        <Card className="bg-navy-900/50 border-navy-700 overflow-hidden">
            <div className="overflow-x-auto">
                <table className="w-full text-left">
                    <thead>
                        <tr className="border-b border-navy-700 bg-navy-950/50">
                            <th className="px-6 py-4 text-[10px] font-bold text-foreground/40 uppercase tracking-widest">Incident ID</th>
                            <th className="px-6 py-4 text-[10px] font-bold text-foreground/40 uppercase tracking-widest">Location</th>
                            <th className="px-6 py-4 text-[10px] font-bold text-foreground/40 uppercase tracking-widest">Hazard Type</th>
                            <th className="px-6 py-4 text-[10px] font-bold text-foreground/40 uppercase tracking-widest">Impact Probability</th>
                            <th className="px-6 py-4 text-[10px] font-bold text-foreground/40 uppercase tracking-widest">Status</th>
                            <th className="px-6 py-4 text-[10px] font-bold text-foreground/40 uppercase tracking-widest">Timestamp</th>
                            <th className="px-6 py-4 text-right"></th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-navy-700/50">
                        {mockData.map((row) => (
                            <tr key={row.id} className="hover:bg-blue-500/5 transition-colors group">
                                <td className="px-6 py-4">
                                    <span className="text-sm font-mono text-blue-400 font-bold">{row.id}</span>
                                </td>
                                <td className="px-6 py-4">
                                    <div className="flex flex-col">
                                        <span className="text-sm font-semibold text-foreground">{row.location}</span>
                                        <span className="text-[10px] text-foreground/40">Uttarakhand, India</span>
                                    </div>
                                </td>
                                <td className="px-6 py-4">
                                    <div className="flex items-center gap-2">
                                        {row.type === 'Landslide' && <ShieldAlert className="w-3.5 h-3.5 text-red-500" />}
                                        <span className="text-sm text-foreground/80">{row.type}</span>
                                    </div>
                                </td>
                                <td className="px-6 py-4">
                                    <div className="flex items-center gap-3">
                                        <div className="w-24 h-1 bg-navy-800 rounded-full overflow-hidden">
                                            <div
                                                className={`h-full ${row.riskScore > 0.8 ? 'bg-red-500' : row.riskScore > 0.5 ? 'bg-orange-500' : 'bg-green-500'}`}
                                                style={{ width: `${row.riskScore * 100}%` }}
                                            />
                                        </div>
                                        <span className="text-xs font-bold text-foreground/60">{(row.riskScore * 100).toFixed(0)}%</span>
                                    </div>
                                </td>
                                <td className="px-6 py-4">
                                    <Badge
                                        variant={row.status === 'Critical' ? 'critical' : row.status === 'Active' ? 'warning' : 'success'}
                                    >
                                        {row.status}
                                    </Badge>
                                </td>
                                <td className="px-6 py-4 text-sm text-foreground/40">
                                    {row.date}
                                </td>
                                <td className="px-6 py-4 text-right">
                                    <div className="flex items-center justify-end gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                                        <button className="p-1.5 hover:bg-navy-700 rounded-lg text-foreground/40 hover:text-foreground transition-colors">
                                            <ExternalLink className="w-4 h-4" />
                                        </button>
                                        <button className="p-1.5 hover:bg-navy-700 rounded-lg text-foreground/40 hover:text-foreground transition-colors">
                                            <MoreHorizontal className="w-4 h-4" />
                                        </button>
                                    </div>
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>

            <div className="px-6 py-4 border-t border-navy-700 bg-navy-950/30 flex items-center justify-between">
                <span className="text-xs text-foreground/40">Showing 5 of 128 registered events</span>
                <div className="flex gap-2">
                    <button className="px-3 py-1 bg-navy-800 border border-navy-700 rounded text-xs text-foreground/60 hover:text-foreground">Previous</button>
                    <button className="px-3 py-1 bg-navy-800 border border-navy-700 rounded text-xs text-foreground/60 hover:text-foreground">Next</button>
                </div>
            </div>
        </Card>
    );
}
