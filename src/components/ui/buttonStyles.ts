import { cn } from '@/lib/cn';

export type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger';
export type ButtonSize = 'sm' | 'md' | 'lg';

const base =
  'inline-flex items-center justify-center gap-2 rounded-[var(--radius-control)] font-semibold whitespace-nowrap transition duration-200 ease-out select-none disabled:pointer-events-none disabled:opacity-50 aria-disabled:pointer-events-none aria-disabled:opacity-50';

const variants: Record<ButtonVariant, string> = {
  primary:
    'bg-action text-white shadow-[0_8px_30px_-10px_rgb(144_56_240/0.7)] hover:brightness-110 hover:shadow-[0_10px_36px_-8px_rgb(200_26_168/0.65)] active:brightness-95',
  secondary:
    'border border-line-strong bg-surface/60 text-fg backdrop-blur hover:border-cyan/70 hover:bg-surface-2 hover:text-white',
  ghost: 'text-fg-muted hover:bg-surface-2 hover:text-fg',
  danger: 'border border-danger/60 bg-danger/10 text-danger hover:bg-danger/20',
};

// Every size keeps a 44px minimum tap target.
const sizes: Record<ButtonSize, string> = {
  sm: 'min-h-11 px-4 text-sm',
  md: 'min-h-12 px-5 text-sm sm:text-base',
  lg: 'min-h-14 px-7 text-base sm:text-lg',
};

/** Class list for button-styled elements (buttons, router links, anchors). */
export function buttonClasses(
  options: { variant?: ButtonVariant; size?: ButtonSize; fullWidth?: boolean } = {},
): string {
  const { variant = 'primary', size = 'md', fullWidth = false } = options;
  return cn(base, variants[variant], sizes[size], fullWidth && 'w-full');
}
