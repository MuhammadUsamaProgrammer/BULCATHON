import { PageHeader } from '@/components/layout/PageHeader';
import { PageMeta } from '@/components/layout/PageMeta';
import { Container } from '@/components/ui/Container';
import { getCollaborators, getOrganizer } from '@/domain/content';
import { useEventContent } from '@/hooks/useEventContent';

export function SocietiesPage() {
  const { content } = useEventContent();
  const organizer = getOrganizer(content);
  const collaboratorCount = getCollaborators(content).length;

  return (
    <>
      <PageMeta title="Societies" description="The societies behind BULCATHON 2026." />
      <PageHeader
        eyebrow="The team"
        title="Societies"
        description={`Organized by ${organizer?.shortName ?? 'the organizing society'} in collaboration with ${collaboratorCount} student societies.`}
      />
      <Container className="py-12">
        <ul className="space-y-3">
          {content.societies.map((society) => (
            <li key={society.id} className="text-fg">
              <span className="font-semibold">{society.name}</span>
              <span className="text-fg-muted"> — {society.activitySummary}</span>
            </li>
          ))}
        </ul>
      </Container>
    </>
  );
}
