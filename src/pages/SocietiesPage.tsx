import { SocietyCard } from '@/components/event/SocietyCard';
import { PageHeader } from '@/components/layout/PageHeader';
import { PageMeta } from '@/components/layout/PageMeta';
import { Container } from '@/components/ui/Container';
import { SectionHeading } from '@/components/ui/SectionHeading';
import {
  getCollaborators,
  getCompetitionsBySociety,
  getOrganizer,
  getPublicCommunityPrograms,
  getSessionsBySociety,
} from '@/domain/content';
import type { Society } from '@/domain/types';
import { useEventContent } from '@/hooks/useEventContent';

export function SocietiesPage() {
  const { content } = useEventContent();
  const organizer = getOrganizer(content);
  const collaborators = getCollaborators(content);
  const community = getPublicCommunityPrograms(content);

  const cardProps = (society: Society) => ({
    society,
    competitions: getCompetitionsBySociety(content, society.id),
    sessions: getSessionsBySociety(content, society.id),
    otherActivities: community
      .filter((program) => program.societyId === society.id)
      .map((program) => program.title),
  });

  return (
    <>
      <PageMeta
        title="Societies"
        description="The organizing and collaborating societies behind BULCATHON 2026."
      />
      <PageHeader
        eyebrow="The team"
        title="Societies"
        description={`Organized by ${organizer?.shortName ?? 'the organizing society'} in collaboration with ${collaborators.length} student societies.`}
      />
      <Container className="space-y-16 py-12">
        {organizer && (
          <section aria-labelledby="organizer-heading">
            <SectionHeading id="organizer-heading" title="Organizing society" />
            <div className="mt-6 max-w-3xl">
              <SocietyCard {...cardProps(organizer)} featured />
            </div>
          </section>
        )}
        <section aria-labelledby="collaborators-heading">
          <SectionHeading id="collaborators-heading" title="Collaborating societies" />
          <ul className="mt-6 grid gap-5 md:grid-cols-2">
            {collaborators.map((society) => (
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
