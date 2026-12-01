import { CheckCircle2, Clock3 } from 'lucide-react';
import type { ContentSection } from '@/domain/types';
import { cn } from '@/lib/cn';

export const DETAILS_COMING_SOON = 'Details coming soon';

/** Placeholder used wherever organizers have not supplied content yet. */
export function ComingSoon({
  label = DETAILS_COMING_SOON,
  className,
}: {
  label?: string;
  className?: string;
}) {
  return (
    <p
      className={cn(
        'flex items-center gap-2 rounded-xl border border-dashed border-line-strong px-4 py-3 text-sm text-fg-muted',
        className,
      )}
    >
      <Clock3 aria-hidden className="size-4 shrink-0 text-fg-subtle" />
      {label}
    </p>
  );
}

/** Renders a competition content section, or "Details coming soon" when empty. */
export function ContentSectionView({ section }: { section: ContentSection }) {
  if (!section || section.length === 0) {
    return <ComingSoon />;
  }

  return (
    <div className="space-y-6">
      {section.map((block, index) => (
        <div key={block.heading ?? index} className="space-y-3">
          {block.heading && <h3 className="text-lg font-semibold text-fg">{block.heading}</h3>}
          {block.paragraphs?.map((paragraph) => (
            <p key={paragraph} className="text-fg-muted">
              {paragraph}
            </p>
          ))}
          {block.bullets && (
            <ul className="grid gap-2 sm:grid-cols-2">
              {block.bullets.map((bullet) => (
                <li key={bullet} className="flex items-start gap-2 text-fg-muted">
                  <CheckCircle2 aria-hidden className="mt-0.5 size-4 shrink-0 text-cyan" />
                  <span>{bullet}</span>
                </li>
              ))}
            </ul>
          )}
          {block.steps && (
            <ol className="relative space-y-3 border-l border-line-strong pl-6">
              {block.steps.map((step, stepIndex) => (
                <li key={step} className="relative text-fg-muted">
                  <span
                    aria-hidden
                    className="absolute top-0 -left-[2.15rem] inline-flex size-6 items-center justify-center rounded-full border border-violet/60 bg-surface-2 font-display text-xs font-semibold text-fg"
                  >
                    {stepIndex + 1}
                  </span>
                  {step}
                </li>
              ))}
            </ol>
          )}
          {block.weights && (
            <ul className="space-y-3">
              {block.weights.map((weight) => (
                <li key={weight.label}>
                  <div className="flex justify-between gap-4 text-sm">
                    <span className="text-fg">{weight.label}</span>
                    <span className="font-display font-semibold text-cyan">{weight.percent}%</span>
                  </div>
                  <div
                    aria-hidden
                    className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-surface-3"
                  >
                    <div
                      className="h-full rounded-full bg-brand"
                      style={{ width: `${weight.percent}%` }}
                    />
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      ))}
    </div>
  );
}
