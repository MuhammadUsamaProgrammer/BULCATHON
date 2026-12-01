import { PageHeader } from '@/components/layout/PageHeader';
import { PageMeta } from '@/components/layout/PageMeta';
import { Container } from '@/components/ui/Container';
import { getVisibleSessions } from '@/domain/content';
import { useEventContent } from '@/hooks/useEventContent';

export function SessionsPage() {
  const { content } = useEventContent();
  const sessions = getVisibleSessions(content);

  return (
    <>
      <PageMeta title="Sessions" description="Free-entry sessions at BULCATHON 2026." />
      <PageHeader
        eyebrow="Free entry"
        title="Sessions"
        description={`${sessions.length} free-entry sessions hosted during BULCATHON.`}
      />
      <Container className="py-12">
        <ul className="space-y-3">
          {sessions.map((session) => (
            <li key={session.id} className="font-semibold text-fg">
              {session.title}
            </li>
          ))}
        </ul>
      </Container>
    </>
  );
}
