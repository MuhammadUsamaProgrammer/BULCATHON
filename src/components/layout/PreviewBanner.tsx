import { FlaskConical } from 'lucide-react';
import { Container } from '@/components/ui/Container';

/**
 * Site-wide notice for shared test builds. Rendered while live registration
 * is disabled, so testers never mistake the demo for real registration.
 */
export function PreviewBanner() {
  return (
    <div
      role="note"
      aria-label="Preview build"
      className="border-b border-violet/40 bg-violet/15 print:hidden"
    >
      <Container className="flex items-start gap-2 py-2 text-xs text-fg sm:items-center sm:text-sm">
        <FlaskConical aria-hidden className="mt-0.5 size-4 shrink-0 text-[#c9a3ff] sm:mt-0" />
        <p>
          <strong className="font-semibold">Preview build.</strong> Registrations, payments and the
          organizer area use demo data only — please don’t enter real personal or payment details.
        </p>
      </Container>
    </div>
  );
}
