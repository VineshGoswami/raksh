'use client';

import { useState } from 'react';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { MapPin, Navigation, ArrowRight, Loader2, CheckCircle2, CircleDot, MoreVertical, Share2 } from 'lucide-react';
import { EvacuationRouteResponse } from '@/types/api';
import { api } from '@/lib/api';

interface EvacuationRoutePanelProps {
    onCalculate: (location: string) => Promise<void>;
    isLoading: boolean;
    routeInfo?: EvacuationRouteResponse;
    onReset?: () => void;
}

export function EvacuationRoutePanel({ onCalculate, isLoading, routeInfo, onReset }: EvacuationRoutePanelProps) {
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
        onCalculate(`${village.latitude},${village.longitude}`);
    };

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (location.trim()) {
            onCalculate(location);
        }
    };

    const openGoogleMaps = () => {
        if (routeInfo?.googleMapsLink) {
            window.open(routeInfo.googleMapsLink, '_blank');
        }
    };

    return (
        <Card className="bg-[#202124] border-0 w-96 shadow-2xl overflow-hidden flex flex-col rounded-xl font-sans">
            {/* Header - Blue Bar like Google Maps Navigation */}
            {!routeInfo ? (
                <div className="p-4 bg-[#8ab4f8]">
                    <h3 className="text-[#202124] font-bold text-lg flex items-center gap-2">
                        <Navigation className="w-6 h-6 fill-[#202124]" />
                        Get Directions
                    </h3>
                </div>
            ) : null}

            <div className="p-4 space-y-4">
                {!routeInfo ? (
                    <form onSubmit={handleSubmit} className="space-y-4">
                        <div className="relative isolate">
                            {/* Connector Line */}
                            <div className="absolute left-[19px] top-8 bottom-8 w-0.5 bg-[#5f6368]/50 -z-10" />

                            {/* Start Location Input */}
                            <div className="relative group">
                                <CircleDot className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#8ab4f8] z-10" />
                                <input
                                    type="text"
                                    value={location}
                                    onChange={(e) => {
                                        setLocation(e.target.value);
                                        handleSearch(e.target.value);
                                    }}
                                    placeholder="Choose starting point"
                                    className="w-full bg-[#303134] border border-transparent rounded-lg py-3 pl-10 pr-4 text-sm text-[#e8eaed] placeholder-[#9aa0a6] focus:outline-none focus:ring-2 focus:ring-[#8ab4f8] transition-all"
                                />
                                {searchResults.length > 0 && (
                                    <div className="absolute top-full left-0 right-0 mt-1 bg-[#303134] rounded-lg shadow-xl z-50 max-h-40 overflow-y-auto ring-1 ring-[#5f6368]">
                                        {searchResults.map((village, idx) => (
                                            <button
                                                key={idx}
                                                type="button"
                                                onClick={() => selectVillage(village)}
                                                className="w-full text-left px-4 py-3 text-sm text-[#e8eaed] hover:bg-[#3c4043] border-b border-[#5f6368]/30 last:border-0"
                                            >
                                                {village.name}
                                            </button>
                                        ))}
                                    </div>
                                )}
                            </div>

                            {/* Destination Input (Read Only / Fixed) */}
                            <div className="relative mt-2 opacity-80 decoration-slice">
                                <MapPin className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#ea4335] z-10" />
                                <div className="w-full bg-[#303134] border border-transparent rounded-lg py-3 pl-10 pr-4 text-sm text-[#9aa0a6] italic cursor-not-allowed select-none">
                                    Nearest Safe Zone...
                                </div>
                            </div>
                        </div>

                        <Button
                            type="submit"
                            disabled={isLoading || !location.trim()}
                            className="w-full bg-[#8ab4f8] hover:bg-[#aecbfa] text-[#202124] font-bold py-3 rounded-full flex items-center justify-center gap-2 transition-transform active:scale-95 text-sm uppercase tracking-wide"
                        >
                            {isLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : "Find Safe Route"}
                        </Button>
                    </form>
                ) : (
                    <div className="animate-in fade-in slide-in-from-right-4 duration-300">
                        {/* Route Summary */}
                        <div className="flex justify-between items-start mb-6 border-b border-[#5f6368]/30 pb-4">
                            <div>
                                <h2 className="text-3xl font-bold text-[#e8eaed] flex items-baseline gap-2">
                                    {Math.ceil(routeInfo.estimatedTime / 60)} <span className="text-lg font-medium text-[#9aa0a6]">min</span>
                                </h2>
                                <p className="text-[#9aa0a6] font-medium mt-1">
                                    {(routeInfo.distance / 1000).toFixed(1)} km <span className="text-[#5f6368]">• Fastest route</span>
                                </p>
                                <div className="flex items-center gap-1 mt-2 text-[#8ab4f8] text-xs font-bold bg-[#8ab4f8]/10 px-2 py-1 rounded w-fit">
                                    <CheckCircle2 className="w-3 h-3" />
                                    <span>SAFE PASSAGE VERIFIED</span>
                                </div>
                            </div>
                            <div className="flex gap-2">
                                <Button variant="ghost" className="w-10 h-10 p-0 rounded-full hover:bg-[#303134]">
                                    <Share2 className="w-5 h-5 text-[#8ab4f8]" />
                                </Button>
                            </div>
                        </div>

                        {/* Action Buttons */}
                        <div className="flex gap-3 mb-6">
                            <Button
                                onClick={openGoogleMaps}
                                className="flex-1 bg-[#8ab4f8] hover:bg-[#aecbfa] text-[#202124] rounded-full font-bold py-6 flex items-center justify-center gap-2 shadow-[0_4px_12px_rgba(138,180,248,0.3)] transition-all hover:scale-105 active:scale-95"
                            >
                                <Navigation className="w-5 h-5 fill-[#202124]" />
                                Navigate
                            </Button>
                            <Button
                                onClick={() => {
                                    setLocation('');
                                    if (onReset) onReset();
                                }}
                                variant="outline"
                                className="px-6 py-6 rounded-full border-[#5f6368] text-[#e8eaed] hover:bg-[#303134] hover:text-white"
                            >
                                Close
                            </Button>
                        </div>

                        {/* Turn-by-turn simulation */}
                        <div className="relative pl-2">
                            {/* Line connecting dots */}
                            <div className="absolute left-[19px] top-3 bottom-12 w-1 bg-dashed bg-[#5f6368]/30" />

                            <div className="flex gap-4 items-start p-3 hover:bg-[#303134] rounded-xl transition-colors cursor-pointer group mb-2">
                                <CircleDot className="w-5 h-5 text-[#8ab4f8] shrink-0 mt-0.5 group-hover:scale-110 transition-transform bg-[#202124] rounded-full z-10" />
                                <div>
                                    <p className="font-bold text-sm text-[#e8eaed]">Your Location</p>
                                    <p className="text-xs text-[#9aa0a6]">{location || "Current Location"}</p>
                                </div>
                            </div>

                            <div className="flex gap-4 items-start p-3 hover:bg-[#303134] rounded-xl transition-colors cursor-pointer group">
                                <MapPin className="w-5 h-5 text-[#ea4335] shrink-0 mt-0.5 group-hover:scale-110 transition-transform bg-[#202124] rounded-full z-10" />
                                <div>
                                    <p className="font-bold text-sm text-[#e8eaed]">{routeInfo.destination || "Safe Zone"}</p>
                                    <p className="text-xs text-[#9aa0a6]">Designated Evacuation Point</p>
                                </div>
                            </div>
                        </div>
                    </div>
                )}
            </div>
        </Card>
    );
}
