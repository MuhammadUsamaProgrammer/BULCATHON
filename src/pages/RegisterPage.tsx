import { useSearchParams } from 'react-router';
import { DemoScenarioPanel } from '@/components/registration/DemoScenarioPanel';
import { RegistrationWizard } from '@/components/registration/RegistrationWizard';
import { PageHeader } from '@/components/layout/PageHeader';
import { PageMeta } from '@/components/layout/PageMeta';
import { Container } from '@/components/ui/Container';
import { Notice } from '@/components/ui/Notice';
import { findCompetitionBySlug } from '@/domain/content';
import { useEventContent } from '@/hooks/useEventContent';
import { useServices } from '@/hooks/useServices';

export function RegisterPage() {
  const { content } = useEventContent();
  const { demo } = useServices();
  const [searchParams] = useSearchParams();
  // Query values are validated; unknown values fall back to no preselection.
  const preselected = findCompetitionBySlug(content, searchParams.get('competition'));
  // `mode=dj-night` opens a DJ Night ticket; `mode=social` is kept as an alias for old links.
  const mode = searchParams.get('mode');
  const preselectSocial = mode === 'dj-night' || mode === 'social';
  const wizardKey = `${preselected?.id ?? ''}|${preselectSocial}`;

  return (
    <>
      <PageMeta
        title="Register"
        description="Register for a BULCATHON 2026 competition or buy a DJ Night ticket."
      />
      <PageHeader
        eyebrow="Registration"
        title="Register"
        description="One registration covers one competition (plus the DJ Night ticket where it applies) or a DJ Night ticket on its own."
        className="print:hidden"
      />
      <Container className="space-y-8 py-10">
        {content.registration.organizerTestMode && (
          <Notice tone="warning" title="Organizer test mode" className="print:hidden">
            You are signed in as the organizer, so you can submit while public registration is
            closed. What you submit is saved as a test registration; delete it from the admin
            dashboard afterwards. Do not transfer money for a test.
          </Notice>
        )}
        {!content.registration.liveRegistrationEnabled && (
          <Notice tone="demo" title="Demo registration" className="print:hidden">
            This is a demonstration. Do not enter real personal or payment information — use the
            synthetic sample buttons instead. Nothing you enter leaves this browser tab.
          </Notice>
        )}
        <RegistrationWizard
          key={wizardKey}
          preselectedCompetitionId={preselected?.id ?? null}
          preselectSocial={preselectSocial && !preselected}
        />
        {demo && <DemoScenarioPanel demo={demo} />}
      </Container>
    </>
  );
}
