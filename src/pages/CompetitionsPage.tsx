import { Link } from 'react-router';
import { PageHeader } from '@/components/layout/PageHeader';
import { PageMeta } from '@/components/layout/PageMeta';
import { Container } from '@/components/ui/Container';
import { CATEGORY_LABELS, getVisibleCompetitions } from '@/domain/content';
import { useEventContent } from '@/hooks/useEventContent';

export function CompetitionsPage() {
  const { content } = useEventContent();
  const competitions = getVisibleCompetitions(content);

  return (
    <>
      <PageMeta
        title="Competitions"
        description={`All ${competitions.length} BULCATHON 2026 competitions.`}
      />
      <PageHeader
        eyebrow="Compete"
        title="Competitions"
        description={`${competitions.length} competitions across tech, creative, business, debate and gaming.`}
      />
      <Container className="py-12">
        <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {competitions.map((competition) => (
            <li key={competition.id}>
              <Link
                to={`/competitions/${competition.slug}`}
                className="flex min-h-11 flex-col rounded-[var(--radius-control)] border border-line bg-surface/70 p-4 hover:border-violet/60"
              >
                <span className="font-semibold text-fg">{competition.name}</span>
                <span className="text-sm text-fg-muted">
                  {CATEGORY_LABELS[competition.category]}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </Container>
    </>
  );
}
