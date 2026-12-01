import type { HTMLAttributes } from 'react';
import { cn } from '@/lib/cn';

export type BadgeTone =
  'neutral' | 'cyan' | 'blue' | 'violet' | 'magenta' | 'emerald' | 'success' | 'warning' | 'danger';

const tones: Record<BadgeTone, string> = {
  neutral: 'border-line-strong bg-surface-2 text-fg-muted',
  cyan: 'border-cyan/40 bg-cyan/10 text-cyan',
  blue: 'border-blue/55 bg-blue/12 text-[#a9a4ff]',
  violet: 'border-violet/45 bg-violet/12 text-[#c9a3ff]',
  magenta: 'border-magenta/45 bg-magenta/10 text-[#ff7ad8]',
  emerald: 'border-emerald-400/40 bg-emerald-400/10 text-emerald-300',
  success: 'border-success/40 bg-success/10 text-success',
  warning: 'border-warning/40 bg-warning/10 text-warning',
  danger: 'border-danger/45 bg-danger/10 text-danger',
};

export interface BadgeProps extends HTMLAttributes<HTMLSpanElement> {
  tone?: BadgeTone;
}

export function Badge({ tone = 'neutral', className, ...rest }: BadgeProps) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold tracking-wide',
        tones[tone],
        className,
      )}
      {...rest}
    />
  );
}
