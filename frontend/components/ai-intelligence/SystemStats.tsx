'use client';

import { Satellite, Radio, Zap, Users } from 'lucide-react';

interface SystemStatsProps {
    satellites: { online: number; total: number };
    sensors: { active: number; total: number };
    latency: number;
    teams: number;
}

export function SystemStats({ satellites, sensors, latency, teams }: SystemStatsProps) {
    return (
        <div className="grid grid-cols-4 gap-4">
            <div className="bg-navy-800 rounded-lg p-4 border border-navy-700/50">
                <div className="flex items-center gap-2 mb-2">
                    <Satellite className="w-4 h-4 text-cyan-500" />
                    <span className="text-xs text-foreground/60">ACTIVE SATELLITES</span>
                </div>
                <p className="text-2xl font-bold text-foreground">
                    {satellites.online}/{satellites.total} <span className="text-sm text-foreground/60">Online</span>
                </p>
            </div>

            <div className="bg-navy-800 rounded-lg p-4 border border-navy-700/50">
                <div className="flex items-center gap-2 mb-2">
                    <Radio className="w-4 h-4 text-green-500" />
                    <span className="text-xs text-foreground/60">GROUND SENSORS</span>
                </div>
                <p className="text-2xl font-bold text-foreground">
                    {sensors.active} <span className="text-sm text-green-500">Active</span>
                </p>
            </div>

            <div className="bg-navy-800 rounded-lg p-4 border border-navy-700/50">
                <div className="flex items-center gap-2 mb-2">
                    <Zap className="w-4 h-4 text-cyan-500" />
                    <span className="text-xs text-foreground/60">API LATENCY</span>
                </div>
                <p className="text-2xl font-bold text-cyan-500">
                    {latency}ms <span className="text-sm text-foreground/60">(Optimal)</span>
                </p>
            </div>

            <div className="bg-navy-800 rounded-lg p-4 border border-navy-700/50">
                <div className="flex items-center gap-2 mb-2">
                    <Users className="w-4 h-4 text-blue-500" />
                    <span className="text-xs text-foreground/60">RESPONSE TEAMS</span>
                </div>
                <p className="text-2xl font-bold text-foreground">
                    {teams} <span className="text-sm text-foreground/60">Standby</span>
                </p>
            </div>
        </div>
    );
}
