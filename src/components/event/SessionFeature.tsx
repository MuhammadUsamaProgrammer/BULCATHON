import { ArrowRight, Ticket } from 'lucide-react';
import type { ReactNode } from 'react';
import { Link } from 'react-router';
import type { Session, Society } from '@/domain/types';
import { cn } from '@/lib/cn';
import { SPEAKERS_TBA } from './SessionCard';

export type SessionFeatureTone = 'ink' | 'amber';

/** A panel table seen from the audience: five seats behind one long desk. */
function PanelArt() {
  return (
    <svg aria-hidden focusable="false" viewBox="0 0 360 150" className="h-full w-auto max-w-full">
      <g fill="#9b7cf0">
        {[60, 120, 180, 240, 300].map((x, index) => (
          <circle key={x} cx={x} cy="46" r="20" fillOpacity={index === 2 ? 1 : 0.55} />
        ))}
      </g>
      <rect x="20" y="78" width="320" height="16" fill="#ffffff" />
      <rect x="44" y="94" width="10" height="56" fill="#ffffff" fillOpacity="0.4" />
      <rect x="306" y="94" width="10" height="56" fill="#ffffff" fillOpacity="0.4" />
      <path d="M180 12v-12" stroke="#00d8ed" strokeWidth="3" />
      <rect x="150" y="104" width="60" height="22" fill="#00d8ed" />
    </svg>
  );
}

/** A single speaker in a stage spotlight. */
function SpotlightArt() {
  return (
    <svg aria-hidden focusable="false" viewBox="0 0 360 150" className="h-full w-auto max-w-full">
      <path d="M150 0h60l70 150H80z" fill="#ffffff" fillOpacity="0.45" />
      <ellipse cx="180" cy="138" rx="104" ry="12" fill="#0e1130" />
      <circle cx="180" cy="64" r="17" fill="#0e1130" />
      <path d="M156 132c0-30 10-46 24-46s24 16 24 46z" fill="#0e1130" />
      <circle cx="300" cy="40" r="26" fill="none" stroke="#0e1130" strokeWidth="3" />
      <circle cx="300" cy="40" r="8" fill="#0e1130" />
    </svg>
  );
}

const TONES: Record<SessionFeatureTone, { panel: string; art: () => ReactNode }> = {
  ink: { panel: 'on-ink', art: PanelArt },
  amber: { panel: 'bg-amber text-brand-ink', art: SpotlightArt },
};

/**
 * Home-page session feature. Each free session gets its own composition so
 * the pair reads as two distinct events, not two copies of one card.
 */
export function SessionFeature({
  session,
  society,
  tone,
  className,
}: {
  session: Session;
  society?: Society;
  tone: SessionFeatureTone;
  className?: string;
}) {
  const { panel, art: Art } = TONES[tone];
  const onAmber = tone === 'amber';
  return (
    <article
      aria-labelledby={`${session.slug}-feature`}
      className={cn(
        'group relative flex h-full flex-col overflow-hidden rounded-[var(--radius-feature)] p-7 sm:p-9',
        panel,
        className,
      )}
    >
      <div className="flex items-start justify-between gap-4">
        <p
          className={cn(
            'inline-flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1 text-sm font-semibold whitespace-nowrap',
            onAmber ? 'bg-brand-ink text-white' : 'bg-white text-brand-ink',
          )}
        >
          <Ticket aria-hidden className="size-4" />
          Free Entry
        </p>
        {society && (
          <p
            className={cn(
              'text-right text-sm',
              onAmber ? 'text-brand-ink/80' : 'text-ink-secondary',
            )}
          >
            Hosted by {society.shortName}
          </p>
        )}
      </div>

      <div className="my-8 h-32 sm:h-36">
        <Art />
      </div>

      <h3
        id={`${session.slug}-feature`}
        className="text-[2rem] leading-[1.05] font-extrabold tracking-[-0.035em] sm:text-[2.5rem]"
      >
        {session.title}
      </h3>
      <p
        className={cn(
          'mt-3 max-w-md text-[1.0625rem] leading-relaxed',
          onAmber ? 'text-brand-ink/85' : 'text-ink-secondary',
        )}
      >
        {session.summary}
      </p>
      <p className={cn('mt-3 text-sm font-medium', onAmber ? 'text-brand-ink' : 'text-ink')}>
        {session.speakersConfirmed ? `${session.speakers.length} speakers confirmed` : SPEAKERS_TBA}
      </p>
      <div className="mt-auto pt-7">
        <Link
          to={`/sessions#${session.slug}`}
          aria-label={`Session details: ${session.title}`}
          className={cn(
            'inline-flex min-h-11 items-center gap-2 font-semibold after:absolute after:inset-0 after:content-[""]',
            onAmber
              ? 'text-brand-ink underline-offset-4 hover:underline'
              : 'text-link hover:text-ink',
          )}
        >
          Session details
          <ArrowRight
            aria-hidden
            className="size-4 transition-transform group-hover:translate-x-0.5 motion-reduce:transition-none"
          />
        </Link>
      </div>
    </article>
  );
}
