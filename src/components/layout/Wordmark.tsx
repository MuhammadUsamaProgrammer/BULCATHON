import { cn } from '@/lib/cn';

/**
 * Text wordmark used until an official transparent logo is supplied. It does
 * not imitate the banner's lettering; the banner itself is shown as artwork.
 */
export function Wordmark({ edition, className }: { edition: number; className?: string }) {
  return (
    <span
      className={cn(
        'inline-flex items-baseline gap-1.5 font-display font-extrabold tracking-[-0.01em] text-ink',
        className,
      )}
    >
      <span>BULCATHON</span>
      <span className="text-[0.72em] font-bold text-accent-mark tabular">{edition}</span>
    </span>
  );
}
