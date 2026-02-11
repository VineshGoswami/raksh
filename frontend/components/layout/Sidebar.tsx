'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { cn } from '@/lib/utils';
import {
    LayoutDashboard,
    Map,
    BarChart3,
    FileText,
    Settings,
    Brain,
    CloudRain,
    Activity,
    Bell,
    Zap
} from 'lucide-react';

const navigation = [
    { name: 'Dashboard', href: '/dashboard', icon: LayoutDashboard },
    { name: 'Simulation', href: '/simulation', icon: Zap },
    { name: 'Map View', href: '/map', icon: Map },
    { name: 'AI Intelligence', href: '/ai-intelligence', icon: Brain },
    { name: 'System Overview', href: '/system-overview', icon: Activity },
    { name: 'Rainfall', href: '/rainfall', icon: CloudRain },
    { name: 'Analytics', href: '/analytics', icon: BarChart3 },
    { name: 'Reports', href: '/reports', icon: FileText },
    { name: 'Settings', href: '/settings', icon: Settings },
];

export function Sidebar() {
    const pathname = usePathname();

    return (
        <div className="flex flex-col h-screen w-64 bg-[var(--navy-950)] border-r border-[var(--navy-700)]/30">
            {/* Logo */}
            <div className="flex items-center gap-3 px-6 py-6 border-b border-[var(--navy-700)]/30">
                <div className="w-10 h-10 bg-indigo-600 rounded-lg flex items-center justify-center shadow-lg shadow-indigo-600/20">
                    <svg
                        className="w-6 h-6 text-white"
                        fill="none"
                        stroke="currentColor"
                        viewBox="0 0 24 24"
                    >
                        <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeWidth={2}
                            d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z"
                        />
                    </svg>
                </div>
                <div>
                    <h1 className="text-lg font-bold text-foreground tracking-tight">RakshaDhara</h1>
                    <p className="text-[10px] uppercase font-bold text-indigo-400/60 tracking-widest">Command Center</p>
                </div>
            </div>

            {/* Navigation */}
            <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
                {navigation.map((item) => {
                    const Icon = item.icon;
                    const isActive = pathname === item.href;

                    return (
                        <Link
                            key={item.name}
                            href={item.href}
                            className={cn(
                                'flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all group',
                                isActive
                                    ? 'bg-indigo-600/10 text-indigo-400 border border-indigo-500/20 shadow-[0_0_15px_rgba(99,102,241,0.1)]'
                                    : 'text-foreground/60 hover:bg-navy-800/50 hover:text-foreground'
                            )}
                        >
                            <Icon className={cn("w-5 h-5", isActive ? "text-indigo-400" : "text-foreground/40 group-hover:text-indigo-400")} />
                            {item.name}
                        </Link>
                    );
                })}
            </nav>

            {/* User Profile */}
            <div className="px-4 py-4 border-t border-navy-700/50">
                <div className="flex items-center gap-3">
                    <div className="w-10 h-10 bg-navy-700 rounded-full flex items-center justify-center">
                        <span className="text-sm font-medium text-foreground">AV</span>
                    </div>
                    <div className="flex-1">
                        <p className="text-sm font-medium text-foreground">Amit Verma</p>
                        <p className="text-xs text-foreground/60">District Admin</p>
                    </div>
                </div>
            </div>
        </div>
    );
}
