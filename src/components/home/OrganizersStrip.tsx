import { ArrowRight } from 'lucide-react';
import { Link } from 'react-router';
import { LogoTile, SocietyLogo } from '@/components/event/SocietyLogo';
import { Container } from '@/components/ui/Container';
import { Eyebrow } from '@/components/ui/SectionHeading';
import { getCoOrganizers, getCompetitionsBySociety, getOrganizers } from '@/domain/content';
import type { EventContent } from '@/domain/types';

/**
 * Organizer hierarchy with the supplied marks (F01): the official organizers
 * (GDGoC BULC and the Debating Society) side by side at the same size, the
 * co-organizers as an even row of tiles, and the host university shown apart
 * from the societies.
 */
export function OrganizersStrip({ content }: { content: EventContent }) {
  const organizers = getOrganizers(content);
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
            to="/organizers"
            className="inline-flex min-h-11 items-center gap-2 font-semibold text-link hover:text-ink"
          >
            Meet the organizers
            <ArrowRight aria-hidden className="size-4" />
          </Link>
        </div>

        <div className="mt-10 grid gap-5 lg:gap-6">
          {organizers.length > 0 && (
            <ul
              aria-label="Organizers"
              className="grid gap-x-6 gap-y-8 rounded-[var(--radius-feature)] on-ink p-6 sm:p-8 md:grid-cols-2"
            >
              {organizers.map((organizer) => (
                <li key={organizer.id} className="flex flex-col gap-6">
                  {/* Stacked on the narrowest phones so long names keep their width. */}
                  <div className="flex flex-col items-start gap-4 min-[400px]:flex-row min-[400px]:items-center min-[400px]:gap-5">
                    <SocietyLogo society={organizer} size="2xl" />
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
                    and {organizers.length > 1 ? 'co-leads' : 'leads'} {content.event.name}{' '}
                    {content.event.edition}.
                  </p>
                </li>
              ))}
            </ul>
          )}

          <div className="rounded-[var(--radius-feature)] border border-border bg-surface p-6 sm:p-8">
            <p className="text-sm font-semibold text-ink-secondary">Co-organizers</p>
            <ul className="mt-5 grid grid-cols-2 gap-x-4 gap-y-7 sm:grid-cols-4">
              {coOrganizers.map((society) => (
                <li key={society.id} className="flex flex-col items-center text-center">
                  <SocietyLogo society={society} size="xl" />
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
