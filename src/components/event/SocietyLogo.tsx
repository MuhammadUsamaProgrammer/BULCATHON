import type { LogoAsset, Society } from '@/domain/types';
import { cn } from '@/lib/cn';

const SIZES = {
  xs: { box: 'size-6 rounded-md', text: 'text-[0.6rem]' },
  sm: { box: 'size-10 rounded-lg', text: 'text-xs' },
  md: { box: 'size-14 rounded-xl', text: 'text-sm' },
  lg: { box: 'size-16 rounded-2xl', text: 'text-base' },
  xl: { box: 'size-24 rounded-2xl', text: 'text-lg' },
  '2xl': { box: 'size-32 rounded-3xl sm:size-36', text: 'text-xl' },
} as const;

export type LogoSize = keyof typeof SIZES;

function initials(shortName: string): string {
  const letters = shortName
    .split(/\s+/)
    .map((word) => word[0])
    .filter(Boolean)
    .join('');
  return letters.slice(0, 3).toUpperCase();
}

/**
 * A supplied logo on a tile of its own background colour, so marks with a
 * black field (TEDx, GDGoC) keep their contrast and none look pasted on. The
 * artwork is never recoloured or stretched: it is drawn with `object-contain`
 * at its native aspect ratio, with explicit dimensions to avoid layout shift.
 */
export function LogoTile({
  logo,
  alt,
  size = 'sm',
  className,
}: {
  logo: LogoAsset;
  /** Empty when the name is shown next to the logo. */
  alt: string;
  size?: LogoSize;
  className?: string;
}) {
  const { box } = SIZES[size];
  const light = logo.background.toLowerCase() !== '#000000';
  return (
    <span
      className={cn(
        box,
        'inline-flex shrink-0 items-center justify-center overflow-hidden',
        // A hairline keeps white tiles visible on white cards and paper.
        light && 'ring-1 ring-ink/10 ring-inset',
        className,
      )}
      style={{ backgroundColor: logo.background }}
    >
      <img
        src={logo.src}
        alt={alt}
        width={logo.width}
        height={logo.height}
        loading="lazy"
        decoding="async"
        className="size-full object-contain"
      />
    </span>
  );
}

/**
 * Society logo, or a neutral monogram until one is supplied. The placeholder
 * never imitates a real logo. Pass `labelled` when the society's name is not
 * shown next to the logo, so the image carries the name.
 */
export function SocietyLogo({
  society,
  size = 'sm',
  labelled = false,
  className,
}: {
  society: Society;
  size?: LogoSize;
  labelled?: boolean;
  className?: string;
}) {
  if (society.logo) {
    return (
      <LogoTile
        logo={society.logo}
        alt={labelled ? `${society.name} logo` : ''}
        size={size}
        className={className}
      />
    );
  }
  const { box, text } = SIZES[size];
  return (
    <span
      aria-hidden
      className={cn(
        box,
        text,
        'inline-flex shrink-0 items-center justify-center border border-line-strong bg-surface-3 font-display font-bold tracking-wide text-fg-muted',
        className,
      )}
    >
      {initials(society.shortName)}
    </span>
  );
}
