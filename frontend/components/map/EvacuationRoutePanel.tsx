'use client';

import { useState } from 'react';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { MapPin, Navigation, ArrowRight, Loader2, CheckCircle2 } from 'lucide-react';

interface EvacuationRoutePanelProps {
    onCalculate: (location: string) => Promise<void>;
    isLoading: boolean;
    routeInfo?: {
        distance: string;
        time: string;
        destination: string;
    };
}

import { api } from '@/lib/api';

export function EvacuationRoutePanel({ onCalculate, isLoading, routeInfo }: EvacuationRoutePanelProps) {
    const [location, setLocation] = useState('');
    const [searchResults, setSearchResults] = useState<any[]>([]);

    const handleSearch = async (query: string) => {
        if (query.length < 2) {
            setSearchResults([]);
            return;
        }
        try {
            const results = await api.searchVillages(query);
            setSearchResults(results);
        } catch (err) {
            console.error(err);
        }
    };

    const selectVillage = (village: any) => {
        setLocation(village.name);
        setSearchResults([]);
        // Pass coordinates directly if onCalculate supports it, 
        // or just set location string and let parent handle it (parent currently expects string)
        // But better to trigger calculation immediately with coordinates if possible.
        // For now, we set the text, and user clicks Calculate or we trigger it?
        // Let's trigger it.
        // But onCalculate expects string. We need to send "lat,lon" string or change parent.

        // We will pass "lat,lon" as string and update parent to handle it.
        onCalculate(`${village.latitude},${village.longitude}`);
    };

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (location.trim()) {
            onCalculate(location);
        }
    };

    return (
        <Card className="p-4 bg-[var(--glass-bg)] backdrop-blur-md border-[var(--navy-700)]/30 w-80 shadow-[0_10px_40px_rgba(0,0,0,0.5)] border border-indigo-500/10">
            <div className="flex items-center gap-2 mb-4 border-b border-navy-700/30 pb-3">
                <Navigation className="w-4 h-4 text-emerald-400" />
                <h3 className="text-sm font-bold text-foreground uppercase tracking-wider">Safe Exit Routing</h3>
            </div>

            {!routeInfo ? (
                <form onSubmit={handleSubmit} className="space-y-4">
                    <div className="space-y-2">
                        <label className="text-[10px] font-bold text-foreground/30 uppercase tracking-[0.2em]">
                            Source Location
                        </label>
                        <div className="relative">
                            <MapPin className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-foreground/30 z-10" />
                            <input
                                type="text"
                                value={location}
                                onChange={(e) => {
                                    setLocation(e.target.value);
                                    handleSearch(e.target.value);
                                }}
                                placeholder="Search village (e.g., Tehri)"
                                className="w-full bg-navy-950/50 border border-navy-700/50 rounded-lg py-2.5 pl-10 pr-4 text-xs text-foreground placeholder-foreground/20 focus:outline-none focus:border-indigo-500/50 focus:ring-1 focus:ring-indigo-500/10 transition-all font-medium"
                            />
                            {searchResults.length > 0 && (
                                <div className="absolute top-full left-0 right-0 mt-1 bg-navy-900 border border-navy-700 rounded-lg shadow-xl z-50 max-h-40 overflow-y-auto">
                                    {searchResults.map((village, idx) => (
                                        <button
                                            key={idx}
                                            type="button"
                                            onClick={() => selectVillage(village)}
                                            className="w-full text-left px-4 py-2 text-xs text-foreground/80 hover:bg-navy-800 transition-colors border-b border-navy-800 last:border-0"
                                        >
                                            <span className="font-bold">{village.name}</span>
                                            <span className="text-foreground/40 ml-2 text-[10px]">Lat: {village.latitude}, Lon: {village.longitude}</span>
                                        </button>
                                    ))}
                                </div>
                            )}
                        </div>
                    </div>

                    <Button
                        type="submit"
                        disabled={isLoading || !location.trim()}
                        className="w-full bg-indigo-600 hover:bg-indigo-500 text-white text-[10px] font-bold uppercase tracking-widest py-3 rounded-lg flex items-center justify-center gap-2 group shadow-lg shadow-indigo-600/20 transition-all border border-indigo-500/50"
                    >
                        {isLoading ? (
                            <Loader2 className="w-4 h-4 animate-spin" />
                        ) : (
                            <>
                                Calculate Safe Path
                                <ArrowRight className="w-3 h-3 group-hover:translate-x-1 transition-transform" />
                            </>
                        )}
                    </Button>
                </form>
            ) : (
                <div className="space-y-4 animate-in fade-in slide-in-from-bottom-2">
                    <div className="bg-emerald-500/5 border border-emerald-500/20 rounded-lg p-3 flex items-start gap-3 shadow-[0_0_15px_rgba(16,185,129,0.05)]">
                        <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
                        <div>
                            <p className="text-[10px] font-bold text-emerald-400 uppercase tracking-wider">Optimal Route Found</p>
                            <p className="text-xs text-foreground/50 font-medium">Path avoids all high-risk zones.</p>
                        </div>
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                        <div className="bg-navy-950/50 p-3 rounded-lg border border-navy-700/50">
                            <p className="text-[9px] uppercase font-bold text-foreground/30 mb-1 tracking-widest text-center">Distance</p>
                            <p className="text-lg font-bold text-foreground text-center tabular-nums">{routeInfo.distance}</p>
                        </div>
                        <div className="bg-navy-950/50 p-3 rounded-lg border border-navy-700/50">
                            <p className="text-[9px] uppercase font-bold text-foreground/30 mb-1 tracking-widest text-center">Travel Time</p>
                            <p className="text-lg font-bold text-foreground text-center tabular-nums">{routeInfo.time}</p>
                        </div>
                    </div>

                    <div className="space-y-1.5 p-1">
                        <p className="text-[9px] font-bold text-foreground/30 uppercase tracking-[0.2em]">Target Destination</p>
                        <p className="text-xs font-bold text-indigo-300 flex items-center gap-2">
                            <span className="w-1.5 h-1.5 bg-indigo-500 rounded-full shadow-[0_0_8px_rgba(99,102,241,0.6)]" />
                            {routeInfo.destination}
                        </p>
                    </div>

                    <Button
                        onClick={() => setLocation('')}
                        variant="ghost"
                        className="w-full text-[9px] uppercase font-bold tracking-widest text-foreground/30 hover:text-foreground/60 transition-colors"
                    >
                        Reset Routing Protocol
                    </Button>
                </div>
            )}
        </Card>
    );
}
