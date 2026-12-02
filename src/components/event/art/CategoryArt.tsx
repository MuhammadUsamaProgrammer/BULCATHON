import type { ReactNode } from 'react';
import type { CompetitionCategory } from '@/domain/types';
import { cn } from '@/lib/cn';
import { CATEGORY_ART, type CategoryArtPalette } from './palette';

/**
 * Category-level compositions for the hero poster: the banner's own symbols
 * (code, assembly, controller, podium) reworked as festival blocks.
 * Decorative only; drawn on a 300 × 150 canvas, cropped from the right.
 */
const MOTIFS: Record<CompetitionCategory, (p: CategoryArtPalette) => ReactNode> = {
  tech: (p) => (
    <>
      <path
        d="M196 34l-30 41 30 41M252 34l30 41-30 41"
        fill="none"
        stroke={p.accent}
        strokeWidth="11"
        strokeLinecap="square"
      />
      <path d="M236 26l-24 98" stroke={p.highlight} strokeWidth="11" />
      <g fill={p.highlight}>
        <rect x="28" y="104" width="78" height="9" rx="4.5" fillOpacity="0.5" />
        <rect x="28" y="122" width="50" height="9" rx="4.5" fillOpacity="0.3" />
      </g>
    </>
  ),
  creative: (p) => (
    <>
      <circle cx="232" cy="78" r="48" fill={p.accent} />
      <rect
        x="168"
        y="26"
        width="72"
        height="72"
        fill={p.highlight}
        transform="rotate(12 204 62)"
      />
      <path d="M244 150l40-74 40 74z" fill={p.contrast} />
    </>
  ),
  business: (p) => (
    <>
      <g fill={p.contrast}>
        <rect x="150" y="108" width="24" height="42" />
        <rect x="182" y="88" width="24" height="62" />
        <rect x="214" y="64" width="24" height="86" />
      </g>
      <path d="M128 140C178 84 226 40 290 28" fill="none" stroke={p.highlight} strokeWidth="7" />
      <circle cx="290" cy="28" r="9" fill={p.highlight} />
    </>
  ),
  debate: (p) => (
    <>
      <path
        d="M120 150a80 80 0 0 1 160 0"
        fill="none"
        stroke={p.contrast}
        strokeWidth="12"
        strokeDasharray="16 9"
      />
      <rect x="182" y="90" width="36" height="60" fill={p.contrast} />
      <rect x="172" y="82" width="56" height="11" fill={p.highlight} />
    </>
  ),
  gaming: (p) => (
    <>
      <rect x="164" y="56" width="26" height="78" fill={p.accent} />
      <rect x="138" y="82" width="78" height="26" fill={p.accent} />
      <circle cx="244" cy="76" r="12" fill={p.contrast} />
      <circle cx="244" cy="114" r="12" fill={p.highlight} />
      <circle cx="272" cy="95" r="12" fill="#ffffff" />
    </>
  ),
};

export function CategoryArt({
  category,
  className,
}: {
  category: CompetitionCategory;
  className?: string;
}) {
  return (
    <svg
      aria-hidden
      focusable="false"
      viewBox="0 0 300 150"
      preserveAspectRatio="xMaxYMid slice"
      className={cn('block size-full', className)}
    >
      {MOTIFS[category](CATEGORY_ART[category])}
    </svg>
  );
}
