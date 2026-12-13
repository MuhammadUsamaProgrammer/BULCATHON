import { LogoTile } from '@/components/event/SocietyLogo';
import { SocietyCard } from '@/components/event/SocietyCard';
import { PageHeader } from '@/components/layout/PageHeader';
import { PageMeta } from '@/components/layout/PageMeta';
import { Container } from '@/components/ui/Container';
import { SectionHeading } from '@/components/ui/SectionHeading';
import {
  getCoOrganizers,
  getCompetitionsBySociety,
  getOrganizers,
  getSessionsBySociety,
  organizerCredit,
} from '@/domain/content';
import type { Society } from '@/domain/types';
import { useEventContent } from '@/hooks/useEventContent';

/**
 * Organizers (F01, F09): GDGoC BULC and the Debating Society as equal
 * official organizers, the co-organizers with their supplied logos, the
 * formats each runs and their social links, and the host university shown
 * apart from the societies.
 */
export function OrganizersPage() {
  const { content } = useEventContent();
  const organizers = getOrganizers(content);
  const credit = organizerCredit(content);
  const coOrganizers = getCoOrganizers(content);
  const { venue } = content.event;

  const cardProps = (society: Society) => ({
    society,
    competitions: getCompetitionsBySociety(content, society.id),
    sessions: getSessionsBySociety(content, society.id),
  });

  return (
    <>
      <PageMeta
        title="Organizers"
        description={`BULCATHON 2026 is organized by ${credit} with ${coOrganizers.length} co-organizing societies.`}
      />
      <PageHeader
        eyebrow="The organizers"
        title="Organizers"
        description={`Organized by ${credit} with ${coOrganizers.length} co-organizing societies at ${venue.name}.`}
      />
      <Container className="space-y-16 py-12 sm:py-16">
        {organizers.length > 0 && (
          <section aria-labelledby="organizer-heading">
            <h2 id="organizer-heading" className="sr-only">
              {organizers.length > 1 ? 'Organizers' : 'Organizer'}
            </h2>
            <ul className="grid gap-5 lg:grid-cols-2">
              {organizers.map((organizer) => (
                <li key={organizer.id}>
                  <SocietyCard {...cardProps(organizer)} featured headingLevel="h3" />
                </li>
              ))}
            </ul>
          </section>
        )}

        <section aria-labelledby="co-organizers-heading">
          <SectionHeading
            id="co-organizers-heading"
            title="Co-organizers"
            description="Societies that run formats across the day with the organizers."
          />
          <ul className="mt-8 grid gap-5 md:grid-cols-2 xl:grid-cols-3">
            {coOrganizers.map((society) => (
              <li key={society.id}>
                <SocietyCard {...cardProps(society)} />
              </li>
            ))}
          </ul>
        </section>

        <section
          aria-labelledby="host-heading"
          className="flex flex-col gap-5 rounded-[var(--radius-feature)] border border-border bg-surface p-6 sm:flex-row sm:items-center sm:p-8"
        >
          {venue.logo && <LogoTile logo={venue.logo} alt="" size="lg" />}
          <div>
            <h2 id="host-heading" className="text-sm font-semibold text-ink-secondary">
              Host venue
            </h2>
            <p className="mt-1 text-xl font-bold tracking-[-0.015em] text-ink">
              {venue.name}, {venue.city}
            </p>
          </div>
        </section>
      </Container>
    </>
  );
}
