import type { Society } from '@/domain/types';
import { cn } from '@/lib/cn';

const sizes = {
  xs: 'size-6 rounded-md text-[0.6rem]',
  sm: 'size-10 rounded-lg text-xs',
  lg: 'size-16 rounded-2xl text-base',
} as const;

function initials(shortName: string): string {
  const letters = shortName
    .split(/\s+/)
    .map((word) => word[0])
    .filter(Boolean)
    .join('');
  return letters.slice(0, 3).toUpperCase();
}

/**
 * Approved society logo, or a neutral monogram placeholder until one is
 * supplied. The placeholder never imitates a real logo.
 */
export function SocietyLogo({
  society,
  size = 'sm',
  className,
}: {
  society: Society;
  size?: keyof typeof sizes;
  className?: string;
}) {
  if (society.logo) {
    return (
      <img
        src={society.logo}
        alt={`${society.name} logo`}
        loading="lazy"
        className={cn(sizes[size], 'shrink-0 bg-white/5 object-contain', className)}
      />
    );
  }
  return (
    <span
      aria-hidden
      className={cn(
        sizes[size],
        'inline-flex shrink-0 items-center justify-center border border-line-strong bg-surface-3 font-display font-bold tracking-wide text-fg-muted',
        className,
      )}
    >
      {initials(society.shortName)}
    </span>
  );
}
