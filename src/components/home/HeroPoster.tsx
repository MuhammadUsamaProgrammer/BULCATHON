import type { CSSProperties } from 'react';
import { CategoryArt } from '@/components/event/art/CategoryArt';
import { CATEGORY_ART } from '@/components/event/art/palette';
import { CATEGORY_LABELS } from '@/domain/content';
import type { CompetitionCategory } from '@/domain/types';
import { cn } from '@/lib/cn';

/** Phones: two wide blocks then three narrow ones; from sm: one row of five. */
const TILES: { category: CompetitionCategory; span: string }[] = [
  { category: 'tech', span: 'col-span-3 sm:col-span-1' },
  { category: 'creative', span: 'col-span-3 sm:col-span-1' },
  { category: 'startup', span: 'col-span-2 sm:col-span-1' },
  { category: 'debate', span: 'col-span-2 sm:col-span-1' },
  { category: 'gaming', span: 'col-span-2 sm:col-span-1' },
];

/**
 * The banner's left and bottom edges dissolve into the hero's ink (the
 * banner's own background is the same navy), so the artwork reads as part of
 * the hero instead of a framed poster. A mask, not a coloured gradient.
 */
const BLEND: CSSProperties = {
  maskImage:
    'linear-gradient(to right, transparent 0, #000 22%), linear-gradient(to top, transparent 0, #000 26%)',
  maskComposite: 'intersect',
  WebkitMaskImage:
    'linear-gradient(to right, transparent 0, #000 22%), linear-gradient(to top, transparent 0, #000 26%)',
  WebkitMaskComposite: 'source-in',
};

/**
 * Hero artwork: the supplied banner, intact and uncropped, running to the
 * right edge of the screen and blending into the hero, with the five division
 * blocks layered over its lower edge. Purely decorative; the same facts are
 * on the page as text.
 */
export function HeroPoster({ counts }: { counts: Record<CompetitionCategory, number> }) {
  return (
    <div aria-hidden className="relative lg:self-center">
      <picture
        className="-mx-5 block animate-settle sm:-mx-8 lg:mr-[calc((min(100vw,84rem)-100vw)/2-3rem)] lg:-ml-16"
        style={{ ...BLEND, animationDelay: '120ms' }}
      >
        <source
          type="image/webp"
          srcSet="/assets/brand/bulcathon-banner-960.webp 960w, /assets/brand/bulcathon-banner-1600.webp 1600w"
          sizes="(min-width: 1024px) 60vw, 100vw"
        />
        <img
          src="/assets/brand/bulcathon-banner.jpg"
          alt=""
          width={1600}
          height={900}
          fetchPriority="high"
          className="block aspect-video h-auto w-full"
        />
      </picture>
      <div className="relative z-10 -mt-8 grid grid-cols-6 gap-2 sm:-mt-12 sm:grid-cols-5 sm:gap-2.5 lg:-mt-20">
        {TILES.map(({ category, span }, index) => {
          const palette = CATEGORY_ART[category];
          return (
            <div
              key={category}
              style={{ animationDelay: `${220 + index * 60}ms` }}
              className={cn(
                'relative h-20 animate-settle overflow-hidden rounded-[0.375rem] sm:h-24 lg:h-28',
                span,
                palette.surface,
              )}
            >
              <CategoryArt category={category} />
              <span
                className={cn(
                  'absolute top-2 left-2.5 text-[0.6875rem] font-semibold sm:top-3 sm:left-3 sm:text-[0.8125rem]',
                  palette.onSurface,
                )}
              >
                {CATEGORY_LABELS[category]}
                <span className="tabular opacity-80"> · {counts[category]}</span>
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
