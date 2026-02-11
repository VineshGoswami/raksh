'use client';

import { useState, useEffect } from 'react';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { api } from '@/lib/api';
import { Region } from '@/types/api';
import { Settings, Bell, Globe, Shield, Save, RefreshCw } from 'lucide-react';

export function SettingsForm() {
    const [regions, setRegions] = useState<Region[]>([]);
    const [selectedRegion, setSelectedRegion] = useState('tehri-garhwal');
    const [isLoading, setIsLoading] = useState(false);
    const [isSaving, setIsSaving] = useState(false);

    useEffect(() => {
        const fetchRegions = async () => {
            try {
                setIsLoading(true);
                const data = await api.getRegions();
                setRegions(data.regions);
            } catch (err) {
                console.error('Failed to fetch regions:', err);
            } finally {
                setIsLoading(false);
            }
        };
        fetchRegions();
    }, []);

    const handleSave = async () => {
        setIsSaving(true);
        // Simulate save
        await new Promise(resolve => setTimeout(resolve, 1000));
        setIsSaving(false);
    };

    return (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            <div className="lg:col-span-2 space-y-6">
                {/* Regional Configuration */}
                <Card className="p-6 bg-navy-900/50 border-navy-700">
                    <div className="flex items-center gap-3 mb-6">
                        <Globe className="w-5 h-5 text-blue-400" />
                        <h3 className="text-lg font-bold text-foreground">Regional Jurisdiction</h3>
                    </div>

                    <div className="space-y-4">
                        <div className="space-y-2">
                            <label className="text-sm font-medium text-foreground/60">Active Monitoring Zone</label>
                            <select
                                value={selectedRegion}
                                onChange={(e) => setSelectedRegion(e.target.value)}
                                className="w-full bg-navy-800 border-navy-700 rounded-lg py-3 px-4 text-foreground focus:outline-none focus:ring-2 focus:ring-blue-500/50 transition-all appearance-none"
                            >
                                {regions.length > 0 ? (
                                    regions.map(r => (
                                        <option key={r.region_code} value={r.region_code}>
                                            {r.region_name}
                                        </option>
                                    ))
                                ) : (
                                    <option value="tehri-garhwal">Tehri Garhwal (Default)</option>
                                )}
                            </select>
                        </div>
                        <p className="text-xs text-foreground/40 italic">
                            Changing the monitoring zone will update all data streams and satellite overlays.
                        </p>
                    </div>
                </Card>

                {/* Alert Thresholds */}
                <Card className="p-6 bg-navy-900/50 border-navy-700">
                    <div className="flex items-center gap-3 mb-6">
                        <Shield className="w-5 h-5 text-red-400" />
                        <h3 className="text-lg font-bold text-foreground">Alert Sensitivity</h3>
                    </div>

                    <div className="space-y-8">
                        <div className="space-y-4">
                            <div className="flex justify-between items-center">
                                <span className="text-sm font-medium text-foreground/80">Flood Probability Trigger</span>
                                <span className="text-sm font-bold text-blue-400">75%</span>
                            </div>
                            <input type="range" className="w-full accent-blue-500 h-1.5 bg-navy-700 rounded-lg appearance-none cursor-pointer" />
                        </div>

                        <div className="space-y-4">
                            <div className="flex justify-between items-center">
                                <span className="text-sm font-medium text-foreground/80">Landslide Risk Sensitivity</span>
                                <span className="text-sm font-bold text-red-400">Critical Only</span>
                            </div>
                            <input type="range" className="w-full accent-red-500 h-1.5 bg-navy-700 rounded-lg appearance-none cursor-pointer" />
                        </div>
                    </div>
                </Card>
            </div>

            <div className="space-y-6">
                {/* Notifications */}
                <Card className="p-6 bg-navy-900/50 border-navy-700">
                    <div className="flex items-center gap-3 mb-6">
                        <Bell className="w-5 h-5 text-purple-400" />
                        <h3 className="text-lg font-bold text-foreground">Notification Links</h3>
                    </div>

                    <div className="space-y-4">
                        {[
                            { label: 'Satellite Anomaly Alerts', active: true },
                            { label: 'Ground Sensor Criticality', active: true },
                            { label: 'Resource Depletion Warnings', active: false },
                            { label: 'Automated Response Logs', active: true }
                        ].map((item, idx) => (
                            <div key={idx} className="flex items-center justify-between py-2">
                                <span className="text-sm text-foreground/80">{item.label}</span>
                                <div className={`w-10 h-5 rounded-full relative transition-colors cursor-pointer ${item.active ? 'bg-blue-600' : 'bg-navy-700'}`}>
                                    <div className={`absolute top-1 w-3 h-3 bg-white rounded-full transition-all ${item.active ? 'left-6' : 'left-1'}`}></div>
                                </div>
                            </div>
                        ))}
                    </div>
                </Card>

                {/* System Actions */}
                <div className="flex flex-col gap-3">
                    <Button
                        onClick={handleSave}
                        disabled={isSaving}
                        className="w-full bg-blue-600 hover:bg-blue-500 text-white font-bold h-12 flex items-center justify-center gap-2"
                    >
                        {isSaving ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                        Save Terminal Config
                    </Button>
                    <Button variant="secondary" className="w-full border-navy-700 text-foreground/60 hover:text-foreground h-12">
                        Reset to Factory Defaults
                    </Button>
                </div>
            </div>
        </div>
    );
}
