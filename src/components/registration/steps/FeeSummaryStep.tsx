import { Pencil } from 'lucide-react';
import type { ReactNode } from 'react';
import { Button } from '@/components/ui/Button';
import { CheckboxField } from '@/components/ui/form';
import { Notice } from '@/components/ui/Notice';
import { AFFILIATION_LABELS } from '@/domain/feeDisplay';
import { formatPKR } from '@/domain/money';
import type { Quote } from '@/domain/registration/types';
import { QuoteBreakdown } from '../QuoteBreakdown';
import type { StepId } from '../wizardModel';
import type { StepProps } from './types';

function SummarySection({
  title,
  step,
  onEdit,
  children,
}: {
  title: string;
  step: StepId;
  onEdit: (step: StepId) => void;
  children: ReactNode;
}) {
  return (
    <section className="rounded-xl border border-line bg-surface/50 p-5" aria-label={title}>
      <div className="flex items-center justify-between gap-3">
        <h3 className="font-semibold text-fg">{title}</h3>
        <Button
          size="sm"
          variant="ghost"
          onClick={() => onEdit(step)}
          leadingIcon={<Pencil aria-hidden className="size-4" />}
          aria-label={`Edit ${title.toLowerCase()}`}
        >
          Edit
        </Button>
      </div>
      <div className="mt-2 text-sm text-fg-muted">{children}</div>
    </section>
  );
}

export function FeeSummaryStep({
  content,
  draft,
  errors,
  quote,
  quoteError,
  changedSince,
  acknowledgedChange,
  onAcknowledgeChange,
  onEdit,
}: StepProps & {
  quote: Quote | null;
  quoteError: string | null;
  /** Previously acknowledged total when the fee has since changed. */
  changedSince: number | null;
  acknowledgedChange: boolean;
  onAcknowledgeChange: (value: boolean) => void;
  onEdit: (step: StepId) => void;
}) {
  const competition = content.competitions.find((c) => c.id === draft.competitionId);
  const p = draft.participant;

  return (
    <div className="space-y-5">
      <SummarySection title="Participant" step="personal" onEdit={onEdit}>
        <p className="font-medium text-fg">{p.fullName}</p>
        <p>
          {p.email} · {p.phone}
        </p>
        <p>
          {draft.affiliation ? AFFILIATION_LABELS[draft.affiliation] : ''} · {p.university}
          {p.enrollmentNumber && draft.affiliation === 'bulc' ? ` · ${p.enrollmentNumber}` : ''}
        </p>
      </SummarySection>

      {draft.mode === 'competition' && competition && (
        <SummarySection title="Competition" step="competition" onEdit={onEdit}>
          <p className="font-medium text-fg">{competition.name}</p>
          {competition.entry.kind === 'team' && (
            <p>
              {draft.team.teamName || 'Unnamed team'} · {draft.team.members.length + 1} members (
              {[p.fullName, ...draft.team.members.map((member) => member.name)]
                .filter(Boolean)
                .join(', ')}
              )
            </p>
          )}
        </SummarySection>
      )}

      <SummarySection
        title="DJ Night ticket"
        step={draft.mode === 'social_only' ? 'type' : 'social'}
        onEdit={onEdit}
      >
        {quote?.socialEntitlement === 'standalone' && 'Standalone DJ Night ticket.'}
        {quote?.socialEntitlement === 'addon' && 'DJ Night ticket added.'}
        {quote?.socialEntitlement === 'included' && 'Included in your registration fee.'}
        {quote?.socialEntitlement === 'included_coverage_unresolved' &&
          'Included for your team; per-member coverage not yet confirmed.'}
        {quote?.socialEntitlement === 'none' && 'No DJ Night ticket.'}
        {!quote && '—'}
      </SummarySection>

      {quote ? (
        <QuoteBreakdown quote={quote} />
      ) : (
        <Notice tone="danger" role="alert" title="No total can be shown yet">
          {quoteError ?? errors.quote}
        </Notice>
      )}

      {quote?.notices.map((notice) => (
        <Notice key={notice} tone="warning" title="Policy not yet confirmed">
          {notice} In this demo you can continue; live registration stays closed until the
          organizers approve a policy.
        </Notice>
      ))}

      {quote && changedSince !== null && (
        <div className="space-y-3">
          <Notice tone="warning" role="alert" title="The fee has changed">
            The organizers updated the fees while you were registering. The total changed from{' '}
            {formatPKR(changedSince)} to {formatPKR(quote.total)}.
          </Notice>
          <CheckboxField
            path="acknowledgeQuote"
            label={`I accept the updated total of ${formatPKR(quote.total)}`}
            checked={acknowledgedChange}
            onChange={onAcknowledgeChange}
            error={errors.acknowledgeQuote}
          />
        </div>
      )}

      <Notice tone="info" title="What happens next">
        After you submit your payment details, your registration is marked{' '}
        <strong>Pending verification</strong>. It becomes <strong>Confirmed</strong> once an
        organizer verifies your payment.
      </Notice>
    </div>
  );
}
