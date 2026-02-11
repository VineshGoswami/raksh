import { cn } from '@/lib/utils';

interface ProgressBarProps {
    value: number;
    max?: number;
    color?: 'blue' | 'red' | 'orange' | 'green' | 'cyan';
    size?: 'sm' | 'md' | 'lg';
    showLabel?: boolean;
    className?: string;
}

export function ProgressBar({
    value,
    max = 100,
    color = 'blue',
    size = 'md',
    showLabel = false,
    className,
}: ProgressBarProps) {
    const percentage = Math.min((value / max) * 100, 100);

    const colors = {
        blue: 'bg-indigo-500 shadow-[0_0_10px_rgba(99,102,241,0.4)]',
        red: 'bg-rose-500 shadow-[0_0_10px_rgba(244,63,94,0.4)]',
        orange: 'bg-amber-500 shadow-[0_0_10px_rgba(251,191,36,0.4)]',
        green: 'bg-emerald-500 shadow-[0_0_10px_rgba(52,211,153,0.4)]',
        cyan: 'bg-violet-500 shadow-[0_0_10px_rgba(168,85,247,0.4)]',
    };

    const sizes = {
        sm: 'h-1',
        md: 'h-2',
        lg: 'h-3',
    };

    return (
        <div className={cn('w-full', className)}>
            {showLabel && (
                <div className="flex justify-between text-sm mb-1">
                    <span className="text-foreground/70">{value}/{max}</span>
                    <span className="text-foreground/70">{percentage.toFixed(0)}%</span>
                </div>
            )}
            <div className={cn('w-full bg-navy-700 rounded-full overflow-hidden', sizes[size])}>
                <div
                    className={cn('h-full rounded-full transition-all duration-500', colors[color])}
                    style={{ width: `${percentage}%` }}
                />
            </div>
        </div>
    );
}
