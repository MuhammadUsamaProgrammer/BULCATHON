import { PRIVACY_PATH } from '@/app/navigation';
import { LegalDocumentView } from '@/components/legal/LegalDocumentView';
import { TERMS_AND_CONDITIONS } from '@/data/legalContent';

/** Public terms and conditions for registration (`/terms`). */
export function TermsPage() {
  return (
    <LegalDocumentView
      document={TERMS_AND_CONDITIONS}
      related={{ label: 'Privacy Policy', to: PRIVACY_PATH }}
    />
  );
}
