import { useParams } from 'react-router';
import { registerPathFor } from '@/app/navigation';
import { PageHeader } from '@/components/layout/PageHeader';
import { PageMeta } from '@/components/layout/PageMeta';
import { ButtonLink } from '@/components/ui/Button';
import { CATEGORY_LABELS, findCompetitionBySlug } from '@/domain/content';
import { useEventContent } from '@/hooks/useEventContent';
import { NotFoundPage } from './NotFoundPage';

export function CompetitionDetailPage() {
  const { slug } = useParams();
  const { content } = useEventContent();
  const competition = findCompetitionBySlug(content, slug);

  if (!competition) {
    return <NotFoundPage />;
  }

  return (
    <>
      <PageMeta title={competition.name} description={competition.summary} />
      <PageHeader
        eyebrow={CATEGORY_LABELS[competition.category]}
        title={competition.name}
        description={competition.tagline ?? competition.summary}
      >
        <ButtonLink to={registerPathFor(competition.slug)}>
          Register for this competition
        </ButtonLink>
      </PageHeader>
    </>
  );
}
