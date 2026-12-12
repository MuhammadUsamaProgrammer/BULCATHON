import { LoaderCircle, Pencil, TicketPercent, X } from 'lucide-react';
import { useState, type ReactNode } from 'react';
import { Button } from '@/components/ui/Button';
import { CheckboxField, TextField } from '@/components/ui/form';
import { Notice } from '@/components/ui/Notice';
import { AFFILIATION_LABELS } from '@/domain/feeDisplay';
import { ZERO_PAYABLE_MESSAGE } from '@/domain/registration/coupons';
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

export interface CouponControls {
  /** The code currently applied to the shown total. */
  applied: string | null;
  checking: boolean;
  error: string | null;
  zeroPayableBlocked: boolean;
  onApply: (code: string) => Promise<void>;
  onRemove: () => void;
}

/** Optional discount code: one per registration, applied as a preview. */
function DiscountCode({ coupon, disabled }: { coupon: CouponControls; disabled: boolean }) {
  const [value, setValue] = useState('');
  const apply = () => {
    if (value.trim() && !coupon.checking) void coupon.onApply(value);
  };

  if (coupon.applied) {
    return (
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-success/40 bg-success/5 p-4">
        <p className="flex items-start gap-2 text-sm text-fg" role="status">
          <TicketPercent aria-hidden className="size-5 shrink-0 text-success" />
          <span>
            Discount code <strong className="font-mono whitespace-nowrap">{coupon.applied}</strong>{' '}
            applied.
          </span>
        </p>
        <Button
          size="sm"
          variant="ghost"
          onClick={() => {
            coupon.onRemove();
            setValue('');
          }}
          leadingIcon={<X aria-hidden className="size-4" />}
        >
          Remove code
        </Button>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:gap-3">
      <TextField
        path="couponCode"
        label="Discount code"
        optional
        autoComplete="off"
        autoCapitalize="characters"
        spellCheck={false}
        value={value}
        onValueChange={setValue}
        onKeyDown={(event) => {
          // Enter applies the code instead of moving to payment.
          if (event.key === 'Enter') {
            event.preventDefault();
            apply();
          }
        }}
        error={coupon.error ?? undefined}
        hint="One code per registration, if the organizers gave you one."
        className="min-w-0 flex-1"
      />
      <Button
        variant="secondary"
        className="sm:mt-[1.625rem]"
        disabled={disabled || coupon.checking || !value.trim()}
        aria-busy={coupon.checking}
        onClick={apply}
        leadingIcon={
          coupon.checking ? (
            <LoaderCircle aria-hidden className="size-4 animate-spin motion-reduce:animate-none" />
          ) : undefined
        }
      >
        {coupon.checking ? 'Checking…' : 'Apply'}
      </Button>
    </div>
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
  coupon,
}: StepProps & {
  coupon: CouponControls;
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
  const isTeam = draft.mode === 'competition' && competition?.entry.kind === 'team';
  // Who holds a DJ Night ticket in a team: everyone when included, otherwise
  // the people the leader selected.
  const ticketHolders = isTeam
    ? [
        ...(draft.socialAddOn ? [p.fullName || 'Team leader'] : []),
        ...draft.team.members.flatMap((member, index) =>
          member.djNight === true ? [member.name || `Member ${index + 2}`] : [],
        ),
      ]
    : [];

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
        {quote &&
          (isTeam
            ? quote.socialEntitlement === 'included'
              ? 'Included for every team member, at no extra charge.'
              : ticketHolders.length > 0
                ? `DJ Night tickets for: ${ticketHolders.join(', ')}.`
                : 'No DJ Night tickets.'
            : {
                standalone: 'Standalone DJ Night ticket.',
                addon: 'DJ Night ticket added.',
                included: 'Included in your registration fee.',
                included_coverage_unresolved: 'Included in your registration fee.',
                none: 'No DJ Night ticket.',
              }[quote.socialEntitlement])}
        {!quote && '—'}
      </SummarySection>

      <section aria-labelledby="discount-heading" className="space-y-3">
        <h3 id="discount-heading" className="sr-only">
          Discount code
        </h3>
        <DiscountCode coupon={coupon} disabled={!quote} />
        {coupon.applied && coupon.error && (
          <p className="text-sm text-danger" role="alert">
            {coupon.error}
          </p>
        )}
      </section>

      {quote ? (
        <QuoteBreakdown quote={quote} />
      ) : (
        <Notice tone="danger" role="alert" title="No total can be shown yet">
          {quoteError ?? errors.quote}
        </Notice>
      )}

      {coupon.zeroPayableBlocked && (
        <Notice tone="danger" role="alert" title="Nothing to pay">
          {ZERO_PAYABLE_MESSAGE} Remove the code to continue.
        </Notice>
      )}

      {quote?.notices.map((notice) => (
        <Notice key={notice} tone="warning" title="To be confirmed by the organizers">
          {notice}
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
