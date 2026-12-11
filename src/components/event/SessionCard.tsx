import { Ticket } from 'lucide-react';
import type { Session, Society } from '@/domain/types';
import { SocietyLogo } from './SocietyLogo';
import { SpeakerCard } from './SpeakerCard';

/**
 * Full session section used on the Sessions page. Speaker cards appear only
 * once speakers are confirmed; there are no placeholder speakers.
 */
export function SessionDetailCard({ session, society }: { session: Session; society?: Society }) {
  const headingId = `${session.slug}-heading`;
  const speakers = session.speakersConfirmed ? session.speakers : [];
  return (
    <article
      id={session.slug}
      aria-labelledby={headingId}
      className="rounded-[var(--radius-feature)] border border-border bg-surface p-6 sm:p-10"
    >
      <div className="flex flex-wrap items-center justify-between gap-4">
        <p className="inline-flex items-center gap-1.5 rounded-full bg-success-soft px-3 py-1 text-sm font-semibold whitespace-nowrap text-success">
          <Ticket aria-hidden className="size-4" />
          Free Entry
        </p>
        {society && (
          <p className="flex items-center gap-3 text-sm text-ink-secondary">
            <SocietyLogo society={society} size="md" />
            <span>
              Hosted by <span className="font-semibold text-ink">{society.name}</span>
            </span>
          </p>
        )}
      </div>
      <h2
        id={headingId}
        className="mt-6 text-[2rem] leading-tight font-extrabold tracking-[-0.03em] text-ink sm:text-[2.5rem]"
      >
        {session.title}
      </h2>
      <div className="mt-4 max-w-3xl space-y-3 text-[1.0625rem] leading-relaxed text-ink-secondary">
        {session.description.map((paragraph) => (
          <p key={paragraph}>{paragraph}</p>
        ))}
      </div>
      {speakers.length > 0 && (
        <section aria-labelledby={`${session.slug}-speakers`} className="mt-8">
          <h3 id={`${session.slug}-speakers`} className="text-lg font-bold text-ink">
            Speakers
          </h3>
          <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {speakers.map((speaker) => (
              <SpeakerCard key={speaker.id} speaker={speaker} />
            ))}
          </div>
        </section>
      )}
    </article>
  );
}
