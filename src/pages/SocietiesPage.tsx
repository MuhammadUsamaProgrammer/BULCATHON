import { SocietyCard } from '@/components/event/SocietyCard';
import { PageHeader } from '@/components/layout/PageHeader';
import { PageMeta } from '@/components/layout/PageMeta';
import { Container } from '@/components/ui/Container';
import { SectionHeading } from '@/components/ui/SectionHeading';
import {
  getCoOrganizers,
  getCompetitionsBySociety,
  getOrganizer,
  getSessionsBySociety,
} from '@/domain/content';
import type { Society } from '@/domain/types';
import { useEventContent } from '@/hooks/useEventContent';

export function SocietiesPage() {
  const { content } = useEventContent();
  const organizer = getOrganizer(content);
  const coOrganizers = getCoOrganizers(content);

  const cardProps = (society: Society) => ({
    society,
    competitions: getCompetitionsBySociety(content, society.id),
    sessions: getSessionsBySociety(content, society.id),
  });

  return (
    <>
      <PageMeta
        title="Societies"
        description="The organizer and co-organizing societies behind BULCATHON 2026."
      />
      <PageHeader
        eyebrow="The team"
        title="Societies"
        description={`Organized by ${organizer?.shortName ?? 'the organizing society'} with ${coOrganizers.length} co-organizing societies.`}
      />
      <Container className="space-y-16 py-12">
        {organizer && (
          <section aria-labelledby="organizer-heading">
            <SectionHeading id="organizer-heading" title="Organizer" />
            <div className="mt-6 max-w-3xl">
              <SocietyCard {...cardProps(organizer)} featured />
            </div>
          </section>
        )}
        <section aria-labelledby="co-organizers-heading">
          <SectionHeading id="co-organizers-heading" title="Co-organizers" />
          <ul className="mt-6 grid gap-5 md:grid-cols-2">
            {coOrganizers.map((society) => (
              <li key={society.id}>
                <SocietyCard {...cardProps(society)} />
              </li>
            ))}
          </ul>
        </section>
      </Container>
    </>
  );
}
