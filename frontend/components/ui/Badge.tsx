import { cn } from '@/lib/utils';
import { ReactNode } from 'react';

interface BadgeProps {
    children: ReactNode;
    variant?: 'critical' | 'warning' | 'info' | 'success' | 'default';
    size?: 'sm' | 'md';
    className?: string;
}

export function Badge({
    children,
    variant = 'default',
    size = 'md',
    className,
}: BadgeProps) {
    const baseStyles = 'inline-flex items-center justify-center rounded-full font-medium';

    const variants = {
        critical: 'bg-rose-500/10 text-rose-500 border border-rose-500/20',
        warning: 'bg-amber-500/10 text-amber-500 border border-amber-500/20',
        info: 'bg-indigo-400/10 text-indigo-400 border border-indigo-400/20',
        success: 'bg-emerald-500/10 text-emerald-500 border border-emerald-500/20',
        default: 'bg-violet-500/10 text-violet-400 border border-violet-500/20',
    };

    const sizes = {
        sm: 'px-2 py-0.5 text-xs',
        md: 'px-3 py-1 text-sm',
    };

    return (
        <span className={cn(baseStyles, variants[variant], sizes[size], className)}>
            {children}
        </span>
    );
}
