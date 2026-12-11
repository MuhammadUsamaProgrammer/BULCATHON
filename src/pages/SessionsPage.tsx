import { SessionDetailCard } from '@/components/event/SessionCard';
import { PageHeader } from '@/components/layout/PageHeader';
import { PageMeta } from '@/components/layout/PageMeta';
import { Container } from '@/components/ui/Container';
import { findSociety, getVisibleSessions } from '@/domain/content';
import { useEventContent } from '@/hooks/useEventContent';

export function SessionsPage() {
  const { content } = useEventContent();
  const sessions = getVisibleSessions(content);

  return (
    <>
      <PageMeta
        title="Sessions"
        description={`${sessions.length} free-entry sessions at BULCATHON 2026.`}
      />
      <PageHeader
        eyebrow="Free entry"
        title="Sessions"
        description={`${sessions.length} free-entry sessions run alongside the competitions. No ticket purchase is needed to attend.`}
      />
      <Container className="space-y-8 py-12">
        {sessions.map((session) => (
          <SessionDetailCard
            key={session.id}
            session={session}
            society={findSociety(content, session.societyId)}
          />
        ))}
      </Container>
    </>
  );
}
