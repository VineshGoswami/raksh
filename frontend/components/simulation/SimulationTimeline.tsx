'use client';

import { Play, Pause, RotateCcw, ChevronLeft, ChevronRight } from 'lucide-react';
import { cn } from '@/lib/utils';

interface SimulationTimelineProps {
    currentTime: number;
    rainfall: number;
    isPlaying: boolean;
    onPlayPause: () => void;
    onTimeChange: (time: number) => void;
}

export function SimulationTimeline({ currentTime, rainfall, isPlaying, onPlayPause, onTimeChange }: SimulationTimelineProps) {
    return (
        <div className="w-full space-y-4">
            <div className="flex justify-between items-center text-[10px] uppercase font-bold tracking-widest text-foreground/40">
                <span>Simulation Timeline</span>
                <div className="flex gap-2">
                    <RotateCcw className="w-3 h-3 cursor-pointer hover:text-white" onClick={() => onTimeChange(0)} />
                    <Play className={cn("w-3 h-3 cursor-pointer hover:text-white", isPlaying && "text-cyan-400")} onClick={onPlayPause} />
                    <ChevronRight className="w-3 h-3 cursor-pointer hover:text-white" />
                </div>
            </div>

            <div className="relative h-1 bg-white/5 rounded-full">
                {/* Progress Bar */}
                <div
                    className="absolute h-full bg-orange-500 rounded-full transition-all duration-300"
                    style={{ width: `${(currentTime / 72) * 100}%` }}
                />

                {/* Thumb */}
                <div
                    className="absolute top-1/2 -translate-y-1/2 w-3 h-3 bg-white border-2 border-orange-500 rounded-full shadow-lg cursor-pointer"
                    style={{ left: `${(currentTime / 72) * 100}%` }}
                />

                {/* Ticks */}
                <div className="absolute -bottom-4 w-full flex justify-between text-[8px] text-foreground/20 font-bold">
                    {[0, 12, 24, 36, 48, 60, 72].map(h => (
                        <span key={h}>{h}h</span>
                    ))}
                </div>
            </div>

            <div className="flex items-center gap-4 pt-2">
                <div className="text-xs font-bold text-white uppercase tracking-tighter">
                    Hour <span className="text-lg font-mono ml-1">{currentTime}</span>
                </div>
                <div className="px-2 py-0.5 bg-green-500/20 text-green-400 text-[10px] font-bold rounded uppercase">
                    Light Rainfall
                </div>
                <div className="text-sm font-mono text-cyan-400">
                    {rainfall.toFixed(1)} mm/hr
                </div>
            </div>
        </div>
    );
}
