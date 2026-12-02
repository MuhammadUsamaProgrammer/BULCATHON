import type { CompetitionCategory } from '@/domain/types';

/**
 * Category artwork palette. Fills are used inside artwork and on small
 * category labels only; text and actions keep the shared ink / blue tokens.
 * Every label pairing is at least 4.5:1 (see docs/DESIGN_SYSTEM.md).
 */
export interface CategoryArtPalette {
  /** Artwork background class. */
  surface: string;
  /** Text colour for labels placed directly on the artwork. */
  onSurface: string;
  /** Raw colours for SVG shapes: base, accent, contrast, highlight. */
  base: string;
  accent: string;
  contrast: string;
  highlight: string;
}

export const CATEGORY_ART: Record<CompetitionCategory, CategoryArtPalette> = {
  tech: {
    surface: 'bg-[#2350cc]',
    onSurface: 'text-white',
    base: '#2350cc',
    accent: '#00d8ed',
    contrast: '#0e1130',
    highlight: '#ffffff',
  },
  creative: {
    surface: 'bg-lilac',
    onSurface: 'text-brand-ink',
    base: '#c6b5f4',
    accent: '#5b3fb8',
    contrast: '#0e1130',
    highlight: '#f414bd',
  },
  business: {
    surface: 'bg-mint',
    onSurface: 'text-brand-ink',
    base: '#9dd8c7',
    accent: '#1d6b55',
    contrast: '#0e1130',
    highlight: '#ffffff',
  },
  debate: {
    surface: 'bg-amber',
    onSurface: 'text-brand-ink',
    base: '#ffb65c',
    accent: '#0e1130',
    contrast: '#0e1130',
    highlight: '#ffffff',
  },
  gaming: {
    surface: 'bg-brand-ink-raised',
    onSurface: 'text-white',
    base: '#1a1e45',
    accent: '#ffb65c',
    contrast: '#2e61e6',
    highlight: '#00d8ed',
  },
};
