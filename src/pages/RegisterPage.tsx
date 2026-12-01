import { useSearchParams } from 'react-router';
import { PageHeader } from '@/components/layout/PageHeader';
import { PageMeta } from '@/components/layout/PageMeta';
import { Container } from '@/components/ui/Container';
import { Notice } from '@/components/ui/Notice';
import { findCompetitionBySlug } from '@/domain/content';
import { useEventContent } from '@/hooks/useEventContent';

export function RegisterPage() {
  const { content } = useEventContent();
  const [searchParams] = useSearchParams();
  // Invalid or unknown query values fall back to no preselection.
  const preselected = findCompetitionBySlug(content, searchParams.get('competition'));

  return (
    <>
      <PageMeta title="Register" description="Register for BULCATHON 2026." />
      <PageHeader eyebrow="Registration" title="Register" />
      <Container className="space-y-4 py-12">
        <Notice tone="demo" title="Demo build">
          This is a demonstration. Do not enter real personal or payment information.
        </Notice>
        {preselected && (
          <p className="text-fg-muted">
            Selected competition: <span className="font-semibold text-fg">{preselected.name}</span>
          </p>
        )}
        <p className="text-fg-muted">The registration form is coming soon.</p>
      </Container>
    </>
  );
}
