'use client';

import { useState } from 'react';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { FileText, Download, Calendar, Filter, Loader2, Sparkles } from 'lucide-react';
import { api } from '@/lib/api';

export function ReportGenerator() {
    const [isGenerating, setIsGenerating] = useState(false);
    const [reportType, setReportType] = useState('full-risk');

    const handleGenerate = async () => {
        try {
            setIsGenerating(true);
            const blob = await api.generateReport(reportType);

            // Create a link to download the blob
            const url = window.URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = `raksha-report-${reportType}-${new Date().toISOString().split('T')[0]}.csv`;
            document.body.appendChild(a);
            a.click();

            // Cleanup
            window.URL.revokeObjectURL(url);
            document.body.removeChild(a);
        } catch (error) {
            console.error('Failed to generate report', error);
        } finally {
            setIsGenerating(false);
        }
    };

    return (
        <Card className="p-6 bg-navy-900/40 backdrop-blur-xl border-navy-700/50 shadow-2xl relative overflow-hidden">
            <div className="absolute top-0 right-0 p-4 opacity-10 pointer-events-none">
                <FileText className="w-24 h-24" />
            </div>

            <div className="relative z-10">
                <div className="flex items-center gap-3 mb-8">
                    <div className="p-2 bg-blue-500/10 rounded-lg">
                        <Sparkles className="w-5 h-5 text-blue-400" />
                    </div>
                    <div>
                        <h3 className="text-xl font-bold text-foreground">Analytics Engine</h3>
                        <p className="text-xs text-foreground/40 font-medium uppercase tracking-widest">Historical Intelligence Generation</p>
                    </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
                    <div className="space-y-2">
                        <label className="text-[10px] font-bold text-foreground/40 uppercase tracking-widest flex items-center gap-2">
                            <Filter className="w-3 h-3" /> Report Objective
                        </label>
                        <select
                            value={reportType}
                            onChange={(e) => setReportType(e.target.value)}
                            className="w-full bg-navy-800/80 border-navy-700 rounded-lg py-2.5 px-3 text-sm text-foreground focus:outline-none focus:ring-1 focus:ring-blue-500/50 transition-all cursor-pointer"
                        >
                            <option value="full-risk">Aggregate Risk Assessment</option>
                            <option value="incidents">Landslide Incidence Log</option>
                            <option value="rainfall">Precipitation Volatility</option>
                            <option value="resources">Resource Utilization Audit</option>
                        </select>
                    </div>

                    <div className="space-y-2">
                        <label className="text-[10px] font-bold text-foreground/40 uppercase tracking-widest flex items-center gap-2">
                            <Calendar className="w-3 h-3" /> Start Boundary
                        </label>
                        <input type="date" className="w-full bg-navy-800/80 border-navy-700 rounded-lg py-2.5 px-3 text-sm text-foreground focus:outline-none" />
                    </div>

                    <div className="space-y-2">
                        <label className="text-[10px] font-bold text-foreground/40 uppercase tracking-widest flex items-center gap-2">
                            <Calendar className="w-3 h-3" /> End Boundary
                        </label>
                        <input type="date" className="w-full bg-navy-800/80 border-navy-700 rounded-lg py-2.5 px-3 text-sm text-foreground focus:outline-none" />
                    </div>

                    <div className="flex items-end">
                        <Button
                            onClick={handleGenerate}
                            disabled={isGenerating}
                            className="w-full bg-blue-600 hover:bg-blue-500 text-white font-bold h-[42px] flex items-center justify-center gap-2 shadow-lg shadow-blue-900/20 group"
                        >
                            {isGenerating ? (
                                <Loader2 className="w-4 h-4 animate-spin" />
                            ) : (
                                <>
                                    Compile Data
                                    <Download className="w-4 h-4 group-hover:translate-y-0.5 transition-transform" />
                                </>
                            )}
                        </Button>
                    </div>
                </div>

                <div className="flex flex-wrap gap-4 pt-6 border-t border-navy-700/50">
                    <span className="px-3 py-1 bg-navy-800 rounded-full text-[10px] text-foreground/60 border border-navy-700">COMPRESSION: ENABLED</span>
                    <span className="px-3 py-1 bg-navy-800 rounded-full text-[10px] text-foreground/60 border border-navy-700">SOURCE: AWS-SENTINEL-2A</span>
                    <span className="px-3 py-1 bg-navy-800 rounded-full text-[10px] text-foreground/60 border border-navy-700">VERSION: RAW-INTEGRITY-3.0</span>
                </div>
            </div>
        </Card>
    );
}
