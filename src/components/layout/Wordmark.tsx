import { cn } from '@/lib/cn';

/**
 * Text wordmark used until an official transparent logo is supplied.
 * Mirrors the banner's white lettering with a gradient accent on the "A".
 */
export function Wordmark({ edition, className }: { edition: number; className?: string }) {
  return (
    <span
      className={cn(
        'inline-flex items-baseline gap-1.5 font-display font-bold tracking-[0.08em] text-fg',
        className,
      )}
    >
      <span>
        BULC<span className="text-gradient">A</span>THON
      </span>{' '}
      <span className="text-[0.7em] font-semibold tracking-normal text-cyan">{edition}</span>
    </span>
  );
}
