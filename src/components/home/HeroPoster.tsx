import { CategoryArt } from '@/components/event/art/CategoryArt';
import { CATEGORY_ART } from '@/components/event/art/palette';
import { CATEGORY_LABELS } from '@/domain/content';
import type { CompetitionCategory } from '@/domain/types';
import { cn } from '@/lib/cn';

/** Mosaic layout: two wide blocks, then three narrow ones (6-column grid). */
const TILES: { category: CompetitionCategory; span: string }[] = [
  { category: 'tech', span: 'col-span-3' },
  { category: 'creative', span: 'col-span-3' },
  { category: 'business', span: 'col-span-2' },
  { category: 'debate', span: 'col-span-2' },
  { category: 'gaming', span: 'col-span-2' },
];

/**
 * Hero artwork: the supplied banner, intact and uncropped, in a frame with
 * the wordmark's angled corner, above blocks for each competition category.
 * Purely decorative — the same facts are available as text on the page.
 */
export function HeroPoster({ counts }: { counts: Record<CompetitionCategory, number> }) {
  return (
    <div
      aria-hidden
      className="relative z-10 grid grid-cols-6 content-start gap-2 sm:gap-2.5 lg:translate-y-14 lg:self-end"
    >
      <picture
        className="col-span-6 block animate-settle overflow-hidden bg-brand-ink [--notch:2rem] notch sm:[--notch:2.5rem]"
        style={{ animationDelay: '120ms' }}
      >
        <source
          type="image/webp"
          srcSet="/assets/brand/bulcathon-banner-960.webp 960w, /assets/brand/bulcathon-banner-1600.webp 1600w"
          sizes="(min-width: 1024px) 46vw, 100vw"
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
      {TILES.map(({ category, span }, index) => {
        const palette = CATEGORY_ART[category];
        return (
          <div
            key={category}
            style={{ animationDelay: `${220 + index * 60}ms` }}
            className={cn(
              'relative h-20 animate-settle overflow-hidden rounded-[0.25rem] sm:h-24 lg:h-32',
              span,
              palette.surface,
            )}
          >
            <CategoryArt category={category} />
            <span
              className={cn(
                'absolute top-2 left-2.5 text-[0.6875rem] font-semibold sm:top-3 sm:left-3.5 sm:text-[0.8125rem]',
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
  );
}
