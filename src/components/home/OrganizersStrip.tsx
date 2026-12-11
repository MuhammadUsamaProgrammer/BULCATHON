import { ArrowRight } from 'lucide-react';
import { Link } from 'react-router';
import { LogoTile, SocietyLogo } from '@/components/event/SocietyLogo';
import { Container } from '@/components/ui/Container';
import { Eyebrow } from '@/components/ui/SectionHeading';
import { getCoOrganizers, getCompetitionsBySociety, getOrganizer } from '@/domain/content';
import type { EventContent } from '@/domain/types';

/**
 * Organizer hierarchy with the supplied marks (F01): GDGoC BULC first and
 * largest, the five co-organizers as an even row of tiles, and the host
 * university shown apart from the societies.
 */
export function OrganizersStrip({ content }: { content: EventContent }) {
  const organizer = getOrganizer(content);
  const coOrganizers = getCoOrganizers(content);
  const { venue } = content.event;

  return (
    <section aria-labelledby="organizers-heading" className="pt-16 pb-4 sm:pt-24">
      <Container>
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <Eyebrow className="mb-4">The organizers</Eyebrow>
            <h2
              id="organizers-heading"
              className="text-[2rem] leading-[1.08] font-bold tracking-[-0.03em] text-ink sm:text-[2.5rem]"
            >
              Six societies, one festival
            </h2>
          </div>
          <Link
            to="/societies"
            className="inline-flex min-h-11 items-center gap-2 font-semibold text-link hover:text-ink"
          >
            Meet the organizers
            <ArrowRight aria-hidden className="size-4" />
          </Link>
        </div>

        <div className="mt-10 grid gap-5 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,2fr)] lg:gap-6">
          {organizer && (
            <div className="flex flex-col justify-between gap-8 rounded-[var(--radius-feature)] on-ink p-6 sm:p-8">
              <div className="flex items-center gap-5">
                <SocietyLogo society={organizer} size="xl" />
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-brand-cyan">Organizer</p>
                  <h3 className="mt-1 text-[1.375rem] leading-tight font-bold tracking-[-0.02em] text-white">
                    {organizer.name}
                  </h3>
                </div>
              </div>
              <p className="text-[0.9375rem] leading-relaxed text-ink-secondary">
                Runs{' '}
                {getCompetitionsBySociety(content, organizer.id)
                  .map((competition) => competition.shortName)
                  .join(', ')}{' '}
                and leads {content.event.name} {content.event.edition}.
              </p>
            </div>
          )}

          <div className="rounded-[var(--radius-feature)] border border-border bg-surface p-6 sm:p-8">
            <p className="text-sm font-semibold text-ink-secondary">Co-organizers</p>
            <ul className="mt-5 grid grid-cols-2 gap-x-4 gap-y-7 sm:grid-cols-3 lg:grid-cols-5">
              {coOrganizers.map((society) => (
                <li key={society.id} className="flex flex-col items-center text-center">
                  <SocietyLogo society={society} size="lg" className="sm:size-20" />
                  <span className="mt-3 text-sm leading-snug font-semibold text-ink">
                    {society.name}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className="mt-5 flex items-center gap-4 rounded-[var(--radius-card)] border border-border bg-surface px-5 py-4 lg:mt-6">
          {venue.logo && <LogoTile logo={venue.logo} alt="" size="md" />}
          <p className="text-[0.9375rem] text-ink-secondary">
            Hosted at <span className="font-semibold text-ink">{venue.name}</span>, {venue.city}
          </p>
        </div>
      </Container>
    </section>
  );
}
