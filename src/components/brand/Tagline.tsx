import { cn } from '@/lib/cn';

/** Brand punctuation colours, in banner order: cyan, violet, magenta. */
const MARKS = [
  'text-accent-mark',
  'text-brand-violet [.on-ink_&]:text-brand-violet-light',
  'text-[#a3127f] [.on-ink_&]:text-brand-magenta',
] as const;

/**
 * Renders the canonical slogan (e.g. "THINK. BUILD. LEAD.") in sentence case
 * with each full stop in one of the banner's accent colours. The text itself
 * still comes from configuration.
 */
export function Tagline({ slogan, className }: { slogan: string; className?: string }) {
  const words = slogan
    .split('.')
    .map((word) => word.trim())
    .filter(Boolean)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase());

  return (
    <span className={cn('font-display', className)}>
      {words.map((word, index) => (
        <span key={word}>
          {index > 0 && ' '}
          {word}
          <span className={MARKS[index % MARKS.length]}>.</span>
        </span>
      ))}
    </span>
  );
}
