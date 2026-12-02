import type { HTMLAttributes } from 'react';
import { cn } from '@/lib/cn';

export type BadgeTone =
  'neutral' | 'cyan' | 'blue' | 'violet' | 'magenta' | 'emerald' | 'success' | 'warning' | 'danger';

const tones: Record<BadgeTone, string> = {
  neutral: 'border-border bg-surface-muted text-ink-secondary',
  cyan: 'border-primary/25 bg-primary-soft text-link',
  blue: 'border-primary/25 bg-primary-soft text-link',
  violet: 'border-brand-violet/25 bg-[#f0ebfd] text-brand-violet',
  magenta: 'border-[#a3127f]/25 bg-[#fcebf6] text-[#a3127f]',
  emerald: 'border-success/25 bg-success-soft text-success',
  success: 'border-success/25 bg-success-soft text-success',
  warning: 'border-warning/25 bg-warning-soft text-warning',
  danger: 'border-danger/25 bg-danger-soft text-danger',
};

export interface BadgeProps extends HTMLAttributes<HTMLSpanElement> {
  tone?: BadgeTone;
}

export function Badge({ tone = 'neutral', className, ...rest }: BadgeProps) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold',
        tones[tone],
        className,
      )}
      {...rest}
    />
  );
}
