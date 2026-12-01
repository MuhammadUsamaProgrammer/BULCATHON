import { ArrowRight, Ticket } from 'lucide-react';
import { Link } from 'react-router';
import { Badge } from '@/components/ui/Badge';
import { Card } from '@/components/ui/Card';
import type { Session, Society } from '@/domain/types';
import { ComingSoon } from './ContentSectionView';
import { EVENT_ICONS } from './icons';
import { SpeakerCard } from './SpeakerCard';

export const SPEAKERS_TBA = 'Speakers to be announced';

function FreeEntryBadge() {
  return (
    <Badge tone="success">
      <Ticket aria-hidden className="size-3" />
      Free Entry
    </Badge>
  );
}

/** Compact teaser used on the home page. */
export function SessionTeaserCard({ session, society }: { session: Session; society?: Society }) {
  const Icon = EVENT_ICONS[session.icon];
  return (
    <Card interactive className="group flex h-full flex-col p-6">
      <div className="flex items-start justify-between gap-3">
        <span className="inline-flex size-12 items-center justify-center rounded-xl border border-line-strong bg-surface-3 text-magenta">
          <Icon aria-hidden className="size-6" />
        </span>
        <FreeEntryBadge />
      </div>
      <h3 className="mt-5 text-xl font-semibold text-fg">{session.title}</h3>
      {society && <p className="mt-1 text-sm text-fg-subtle">Hosted by {society.shortName}</p>}
      <p className="mt-3 text-sm text-fg-muted">{session.summary}</p>
      <p className="mt-3 text-sm text-fg-subtle">
        {session.speakersConfirmed ? `${session.speakers.length} speakers confirmed` : SPEAKERS_TBA}
      </p>
      <div className="mt-auto pt-6">
        <Link
          to={`/sessions#${session.slug}`}
          aria-label={`Session details: ${session.title}`}
          className="inline-flex min-h-11 items-center gap-2 font-semibold text-cyan after:absolute after:inset-0 after:rounded-[var(--radius-card)] after:content-[''] hover:text-white"
        >
          Session details
          <ArrowRight aria-hidden className="size-4" />
        </Link>
      </div>
    </Card>
  );
}

/** Full session section used on the Sessions page. */
export function SessionDetailCard({ session, society }: { session: Session; society?: Society }) {
  const Icon = EVENT_ICONS[session.icon];
  const headingId = `${session.slug}-heading`;
  return (
    <Card className="p-6 sm:p-8">
      <article id={session.slug} aria-labelledby={headingId}>
        <div className="flex flex-wrap items-center gap-3">
          <span className="inline-flex size-12 items-center justify-center rounded-xl border border-line-strong bg-surface-3 text-magenta">
            <Icon aria-hidden className="size-6" />
          </span>
          <FreeEntryBadge />
        </div>
        <h2 id={headingId} className="mt-5 text-2xl font-bold text-fg sm:text-3xl">
          {session.title}
        </h2>
        {society && <p className="mt-1 text-fg-subtle">Hosted by {society.name}</p>}
        <div className="mt-4 space-y-3 text-fg-muted">
          {session.description.map((paragraph) => (
            <p key={paragraph}>{paragraph}</p>
          ))}
        </div>
        <h3 className="mt-8 text-lg font-semibold text-fg">Speakers</h3>
        {session.speakersConfirmed && session.speakers.length > 0 ? (
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            {session.speakers.map((speaker) => (
              <SpeakerCard key={speaker.id} speaker={speaker} />
            ))}
          </div>
        ) : (
          <ComingSoon label={SPEAKERS_TBA} className="mt-4" />
        )}
      </article>
    </Card>
  );
}
