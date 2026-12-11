import { TERMS_PATH } from '@/app/navigation';
import { LegalDocumentView } from '@/components/legal/LegalDocumentView';
import { PRIVACY_POLICY } from '@/data/legalContent';

/** Public privacy policy (`/privacy`), also linked from Google OAuth branding. */
export function PrivacyPolicyPage() {
  return (
    <LegalDocumentView
      document={PRIVACY_POLICY}
      related={{ label: 'Terms & Conditions', to: TERMS_PATH }}
    />
  );
}
