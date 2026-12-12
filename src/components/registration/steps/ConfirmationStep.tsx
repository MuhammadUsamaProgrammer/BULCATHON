import { Badge } from '@/components/ui/Badge';
import { Button, ButtonLink } from '@/components/ui/Button';
import { Notice } from '@/components/ui/Notice';
import { formatPKR } from '@/domain/money';
import { REGISTRATION_STATUS_LABELS } from '@/domain/registration/types';
import type { SubmissionReceipt } from '@/services/contracts';
import { CheckCircle2, Copy, Mail, Printer, RotateCcw } from 'lucide-react';
import { useState } from 'react';

export function ConfirmationStep({
  receipt,
  onRegisterAnother,
  submissionNotice,
}: {
  receipt: SubmissionReceipt;
  onRegisterAnother: () => void;
  /** A required submission handled after registration (Launchpad Live's pitch deck). */
  submissionNotice?: string;
}) {
  const [copyMessage, setCopyMessage] = useState('');

  const copyId = async () => {
    try {
      await navigator.clipboard.writeText(receipt.registrationId);
      setCopyMessage('Registration ID copied.');
    } catch {
      setCopyMessage('Copy failed — please select the ID and copy it manually.');
    }
  };

  return (
    <div className="space-y-6">
      {receipt.isDemo && (
        <Notice tone="demo" title="Demo confirmation">
          This is a demonstration record. No payment was taken and no email was sent.
        </Notice>
      )}

      <div
        id="registration-receipt"
        className="rounded-[var(--radius-card)] border border-success/40 bg-success/5 p-6 sm:p-8"
      >
        <div className="flex items-start gap-3">
          <CheckCircle2 aria-hidden className="mt-1 size-7 shrink-0 text-success" />
          <div>
            <p className="text-xl font-bold text-fg">Registration submitted</p>
            <p className="mt-1 text-fg-muted">
              Keep your registration ID for any questions about your entry.
            </p>
          </div>
        </div>

        <dl className="mt-6 grid gap-4 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <dt className="text-sm text-fg-subtle">Registration ID</dt>
            <dd className="mt-1 flex flex-wrap items-center gap-3">
              <span className="font-mono text-xl font-bold tracking-wider break-all text-fg sm:text-2xl">
                {receipt.registrationId}
              </span>
              <Button
                size="sm"
                variant="secondary"
                className="print:hidden"
                onClick={() => void copyId()}
                leadingIcon={<Copy aria-hidden className="size-4" />}
              >
                Copy ID
              </Button>
              <span role="status" className="text-sm text-fg-muted">
                {copyMessage}
              </span>
            </dd>
          </div>
          <div>
            <dt className="text-sm text-fg-subtle">Registered for</dt>
            <dd className="mt-1 font-medium text-fg">{receipt.itemLabel}</dd>
          </div>
          <div>
            <dt className="text-sm text-fg-subtle">Amount</dt>
            <dd className="mt-1 font-medium text-fg">{formatPKR(receipt.amount)}</dd>
          </div>
          <div>
            <dt className="text-sm text-fg-subtle">Status</dt>
            <dd className="mt-1">
              <Badge tone="warning">{REGISTRATION_STATUS_LABELS[receipt.status]}</Badge>
            </dd>
          </div>
        </dl>
      </div>

      {submissionNotice && (
        <Notice tone="warning" title="Pitch deck still required">
          {submissionNotice}
        </Notice>
      )}

      <section aria-labelledby="next-steps-heading">
        <h3 id="next-steps-heading" className="font-semibold text-fg">
          Next steps
        </h3>
        <ol className="mt-3 list-decimal space-y-2 pl-5 text-fg-muted">
          <li>
            An organizer matches your transaction ID and payment screenshot to the payment received.
          </li>
          <li>
            Your status changes from Pending verification to Confirmed once the payment is verified.
          </li>
          <li>Bring what your competition page lists under “What to bring”.</li>
        </ol>
      </section>

      <Notice
        tone="info"
        title={receipt.emailDelivery === 'simulated' ? 'Email simulation' : 'What happens next'}
      >
        <span className="flex items-start gap-1.5 [overflow-wrap:anywhere] break-words">
          <Mail aria-hidden className="size-4" />
          {receipt.emailDelivery === 'simulated'
            ? `In the live system a confirmation email would be sent to ${receipt.emailTo}. This demo does not send email.`
            : receipt.emailDelivery === 'manual'
              ? `Keep your registration ID. The organizers will contact you at email or on WhatsApp once your payment has been verified.`
              : `A confirmation email is on its way to ${receipt.emailTo}.`}
        </span>
      </Notice>

      <div className="flex flex-wrap gap-3 print:hidden">
        <Button
          variant="secondary"
          onClick={() => window.print()}
          leadingIcon={<Printer aria-hidden className="size-4" />}
        >
          Print receipt
        </Button>
        <Button
          variant="ghost"
          onClick={onRegisterAnother}
          leadingIcon={<RotateCcw aria-hidden className="size-4" />}
        >
          Start another registration
        </Button>
        {receipt.isDemo && (
          <ButtonLink to="/admin" variant="ghost">
            Open the organizer demo
          </ButtonLink>
        )}
      </div>
    </div>
  );
}
