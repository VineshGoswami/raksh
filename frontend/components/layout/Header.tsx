'use client';

import { Bell } from 'lucide-react';
import { Badge } from '@/components/ui/Badge';

interface HeaderProps {
    title: string;
    subtitle?: string;
    showNotifications?: boolean;
    notificationCount?: number;
}

export function Header({
    title,
    subtitle,
    showNotifications = true,
    notificationCount = 0,
}: HeaderProps) {
    return (
        <div className="flex items-center justify-between px-8 py-6 bg-[var(--glass-bg)] backdrop-blur-md border-b border-[var(--navy-700)]/30">
            <div>
                <h1 className="text-2xl font-bold text-foreground tracking-tight">{title}</h1>
                {subtitle && (
                    <div className="flex items-center gap-2 mt-1">
                        <span className="relative flex h-2 w-2">
                            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-green-400 opacity-75"></span>
                            <span className="relative inline-flex rounded-full h-2 w-2 bg-green-500"></span>
                        </span>
                        <p className="text-sm text-foreground/50 font-medium">{subtitle}</p>
                    </div>
                )}
            </div>

            {showNotifications && (
                <div className="flex items-center gap-4">
                    <div className="relative">
                        <button className="w-10 h-10 bg-navy-800/50 hover:bg-navy-700/50 border border-navy-700/50 rounded-lg flex items-center justify-center transition-colors">
                            <Bell className="w-5 h-5 text-foreground/70" />
                        </button>
                        {notificationCount > 0 && (
                            <span className="absolute -top-1 -right-1 w-5 h-5 bg-rose-500 rounded-full flex items-center justify-center text-[10px] font-bold text-white shadow-lg shadow-rose-500/20">
                                {notificationCount}
                            </span>
                        )}
                    </div>

                    <select className="px-3 py-2 bg-navy-800/50 border border-navy-700/50 rounded-lg text-sm text-foreground/80 focus:outline-none focus:border-indigo-500/50 focus:ring-1 focus:ring-indigo-500/20 transition-all">
                        <option>Last 24 Hours</option>
                        <option>Last 7 Days</option>
                        <option>Last 30 Days</option>
                    </select>
                </div>
            )}
        </div>
    );
}
