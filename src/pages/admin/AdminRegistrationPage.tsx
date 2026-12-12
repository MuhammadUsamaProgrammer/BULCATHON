import { ArrowLeft, Check, ImageOff, Mail, X } from 'lucide-react';
import { useCallback, useState, type ReactNode } from 'react';
import { Link, useParams } from 'react-router';
import { StatusBadge } from '@/components/admin/StatusBadge';
import { QuoteBreakdown } from '@/components/registration/QuoteBreakdown';
import { PageMeta } from '@/components/layout/PageMeta';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Dialog } from '@/components/ui/Dialog';
import { ErrorState, LoadingState } from '@/components/ui/feedback';
import { TextAreaField } from '@/components/ui/form';
import { Notice } from '@/components/ui/Notice';
import { DJ_TICKET_LABELS, formatPktTimestamp } from '@/domain/admin/export';
import { AFFILIATION_LABELS } from '@/domain/feeDisplay';
import { formatPKR } from '@/domain/money';
import { maskCnic } from '@/domain/registration/cnic';
import { describeCouponValue } from '@/domain/registration/coupons';
import { paidAmountMismatch } from '@/domain/registration/sender';
import { REGISTRATION_STATUS_LABELS } from '@/domain/registration/types';
import { useAdminQuery } from '@/hooks/useAdminQuery';
import { useEventContent } from '@/hooks/useEventContent';
import { useServices } from '@/hooks/useServices';

/** Loads the private screenshot through the server, for the signed-in organizer only. */
function PaymentScreenshot({ id }: { id: string }) {
  const { admin } = useServices();
  const [state, setState] = useState<
    | { status: 'idle' }
    | { status: 'loading' }
    | { status: 'ready'; url: string }
    | { status: 'error'; message: string }
  >({ status: 'idle' });
  const fetchScreenshot = admin.getPaymentScreenshot?.bind(admin);
  if (!fetchScreenshot) return null;
  const load = async () => {
    setState({ status: 'loading' });
    const result = await fetchScreenshot(id);
    setState(
      result.ok
        ? { status: 'ready', url: URL.createObjectURL(result.data) }
        : { status: 'error', message: result.error.message },
    );
  };
  if (state.status === 'ready') {
    return (
      <a href={state.url} target="_blank" rel="noreferrer" className="mt-2 block">
        <img
          src={state.url}
          alt={`Payment screenshot for ${id}`}
          className="max-h-[32rem] w-auto rounded-lg border border-line"
        />
      </a>
    );
  }
  return (
    <div className="mt-2 space-y-1">
      <Button variant="secondary" disabled={state.status === 'loading'} onClick={() => void load()}>
        {state.status === 'loading' ? 'Loading screenshot…' : 'View payment screenshot'}
      </Button>
      {state.status === 'error' && <p className="text-danger">{state.message}</p>}
    </div>
  );
}

/** Downloads a private Launchpad file through the server, for the signed-in organizer. */
function PitchFileLink({
  id,
  index,
  name,
  label,
}: {
  id: string;
  index: number;
  name: string;
  label: string;
}) {
  const { admin } = useServices();
  const [state, setState] = useState<'idle' | 'loading' | string>('idle');
  const fetchFile = admin.getPitchFile?.bind(admin);
  if (!fetchFile) return null;
  const download = async () => {
    setState('loading');
    const result = await fetchFile(id, index);
    if (!result.ok) {
      setState(result.error.message);
      return;
    }
    const url = URL.createObjectURL(result.data);
    const link = document.createElement('a');
    link.href = url;
    link.download = name;
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 10_000);
    setState('idle');
  };
  return (
    <span className="ml-2 inline-flex flex-wrap items-center gap-2">
      <Button
        variant="secondary"
        size="sm"
        disabled={state === 'loading'}
        onClick={() => void download()}
        aria-label={`Download ${label}: ${name}`}
      >
        {state === 'loading' ? 'Downloading…' : 'Download'}
      </Button>
      {state !== 'idle' && state !== 'loading' && <span className="text-danger">{state}</span>}
    </span>
  );
}

const EMAIL_LABELS = {
  registration_received: 'Registration received',
  registration_confirmed: 'Registration confirmed',
  registration_rejected: 'Registration rejected',
} as const;

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <Card className="p-5 sm:p-6">
      <h2 className="text-lg font-semibold text-fg">{title}</h2>
      <div className="mt-4">{children}</div>
    </Card>
  );
}

function Field({ label, value }: { label: string; value: ReactNode }) {
  return (
    <div>
      <dt className="text-xs text-fg-subtle">{label}</dt>
      <dd className="mt-0.5 break-words text-fg">
        {value || <span className="text-fg-subtle">—</span>}
      </dd>
    </div>
  );
}

function formatBytes(bytes: number) {
  return bytes < 1024 * 1024
    ? `${Math.round(bytes / 1024)} KB`
    : `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function AdminRegistrationPage() {
  const { id = '' } = useParams();
  const { admin } = useServices();
  const { content } = useEventContent();
  const load = useCallback(() => admin.getRegistration(id), [admin, id]);
  const detail = useAdminQuery(load);
  const [dialog, setDialog] = useState<'approve' | 'reject' | null>(null);
  const [reason, setReason] = useState('');
  const [reasonError, setReasonError] = useState<string | undefined>();
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState<{ tone: 'success' | 'danger'; text: string } | null>(
    null,
  );

  if (detail.status === 'loading' && !detail.data)
    return <LoadingState label="Loading registration…" />;
  if (!detail.data) {
    return (
      <div className="space-y-6">
        <PageMeta title="Registration not found" />
        <h1 className="text-3xl font-bold">Registration not found</h1>
        <ErrorState
          title="We couldn’t find that registration"
          message={detail.status === 'error' ? detail.error.message : undefined}
        />
        <Link to="/admin" className="inline-flex min-h-11 items-center gap-2 text-cyan">
          <ArrowLeft aria-hidden className="size-4" /> Back to dashboard
        </Link>
      </div>
    );
  }

  const { record, emailEvents } = detail.data;
  const competition = content.competitions.find((c) => c.id === record.competitionId);
  const p = record.participant;
  const pending = record.status === 'pending_verification';

  const decide = async () => {
    if (!dialog) return;
    setBusy(true);
    const result = await admin.verifyPayment(
      record.id,
      dialog === 'approve' ? { decision: 'approve' } : { decision: 'reject', reason },
    );
    setBusy(false);
    if (!result.ok) {
      if (result.error.fieldErrors?.reason) {
        setReasonError(result.error.fieldErrors.reason);
        return;
      }
      setDialog(null);
      setFeedback({ tone: 'danger', text: result.error.message });
      return;
    }
    setDialog(null);
    setReason('');
    setReasonError(undefined);
    setFeedback({
      tone: 'success',
      text: result.data.isDemo
        ? result.data.status === 'confirmed'
          ? 'Payment approved. The registration is confirmed and a confirmation email event was recorded (simulated).'
          : 'Payment rejected. The seat and clash lock were released and a status email event was recorded (simulated).'
        : result.data.status === 'confirmed'
          ? 'Payment approved. The registration is confirmed. Let the participant know by email or WhatsApp.'
          : 'Payment rejected. The seat and clash lock were released. Let the participant know the reason by email or WhatsApp.',
    });
  };

  return (
    <div className="space-y-6">
      <PageMeta title={`Registration ${record.id}`} />
      <Link
        to="/admin"
        className="inline-flex min-h-11 items-center gap-2 text-sm text-fg-muted hover:text-fg"
      >
        <ArrowLeft aria-hidden className="size-4" /> Back to dashboard
      </Link>

      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="text-sm text-fg-subtle">Registration</p>
          <h1 className="font-mono text-2xl font-bold break-all text-fg sm:text-3xl">
            {record.id}
          </h1>
          {record.isTest && (
            <p className="mt-1 text-sm font-semibold text-warning">
              Test registration — delete it from the dashboard after testing.
            </p>
          )}
          <p className="mt-2 text-fg-muted">
            {competition?.name ?? 'DJ Night ticket only'} · submitted{' '}
            {formatPktTimestamp(record.createdAt)} PKT
          </p>
        </div>
        <StatusBadge status={record.status} />
      </div>

      {record.isDemo && (
        <Notice tone="demo" title="Demo record">
          Synthetic data. Decisions here only change this tab’s demo state; no email is sent.
        </Notice>
      )}

      <div role="status" aria-live="polite">
        {feedback && <Notice tone={feedback.tone}>{feedback.text}</Notice>}
      </div>

      {pending && (
        <Card className="flex flex-col gap-3 border-warning/40 p-5 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-fg-muted">
            Match the transaction ID, amount and screenshot to the received payment, then record
            your decision.
          </p>
          <div className="flex flex-wrap gap-3">
            <Button
              onClick={() => setDialog('approve')}
              leadingIcon={<Check aria-hidden className="size-4" />}
            >
              Approve payment
            </Button>
            <Button
              variant="danger"
              onClick={() => setDialog('reject')}
              leadingIcon={<X aria-hidden className="size-4" />}
            >
              Reject payment
            </Button>
          </div>
        </Card>
      )}

      <div className="grid gap-6 lg:grid-cols-2">
        <Section title={record.team ? 'Captain' : 'Participant'}>
          <dl className="grid gap-4 sm:grid-cols-2">
            <Field label="Full name" value={p.fullName} />
            <Field label="Affiliation" value={AFFILIATION_LABELS[record.affiliation]} />
            <Field label="Email" value={p.email} />
            <Field label="WhatsApp" value={p.phone} />
            <Field
              label="Registration"
              value={record.mode === 'social_only' ? 'DJ Night ticket only' : 'Competition entry'}
            />
            <Field label="DJ Night ticket" value={DJ_TICKET_LABELS[record.socialEntitlement]} />
            {p.university && <Field label="University" value={p.university} />}
            {p.department && <Field label="Department / program" value={p.department} />}
            {p.semester && <Field label="Semester" value={p.semester} />}
            {record.affiliation === 'bulc' && (
              <Field label="Enrollment number" value={p.enrollmentNumber} />
            )}
            {p.cnic && (
              <Field
                label="CNIC (masked)"
                value={<span className="font-mono">{maskCnic(p.cnic)}</span>}
              />
            )}
            {record.studentIdFile && (
              <Field
                label="Student ID card (legacy)"
                value={`${record.studentIdFile.name} (not stored in demo)`}
              />
            )}
          </dl>
        </Section>

        <Section title="Payment evidence">
          <dl className="grid gap-4 sm:grid-cols-2">
            {record.payment.sender ? (
              <>
                <Field label="Sender name" value={record.payment.sender.senderName} />
                <Field
                  label="Transaction ID"
                  value={<span className="font-mono">{record.payment.sender.transactionId}</span>}
                />
                <Field
                  label="Amount due (calculated by the website)"
                  value={formatPKR(record.quote.total)}
                />
                {record.payment.sender.paidAmount && (
                  <Field
                    label="Amount typed by participant (older record)"
                    value={formatPKR(Number(record.payment.sender.paidAmount))}
                  />
                )}
              </>
            ) : (
              <Field
                label="Transaction ID (legacy record)"
                value={<span className="font-mono">{record.payment.transactionId ?? '—'}</span>}
              />
            )}
          </dl>
          {record.payment.sender &&
            paidAmountMismatch(record.payment.sender, record.quote.total) && (
              <p className="mt-2 text-sm font-medium text-warning">
                The amount typed differs from the {formatPKR(record.quote.total)} due. Review it
                manually and contact the participant if needed.
              </p>
            )}
          <div className="mt-4 flex items-center gap-4 rounded-xl border border-dashed border-line-strong p-4">
            <span className="inline-flex size-16 shrink-0 items-center justify-center rounded-lg bg-surface-3 text-fg-subtle">
              <ImageOff aria-hidden className="size-7" />
            </span>
            <div className="min-w-0 text-sm">
              <p className="truncate font-medium text-fg">{record.payment.screenshot.name}</p>
              <p className="text-fg-subtle">
                {formatBytes(record.payment.screenshot.size)} · {record.payment.screenshot.type}
              </p>
              {record.isDemo ? (
                <p className="mt-1 text-fg-muted">
                  Demo preview: screenshots never leave the registrant’s browser in Phase 1. Phase 2
                  shows the private image to authorized organizers only.
                </p>
              ) : (
                <PaymentScreenshot id={record.id} />
              )}
            </div>
          </div>
        </Section>

        {record.team && (
          <Section
            title={`${record.team.teamName || `Captain ${p.fullName}`} (${record.team.members.length + 1} members)`}
          >
            <ul className="space-y-3">
              {record.team.members.map((member, index) => (
                <li
                  key={`${member.name}-${index}`}
                  className="rounded-lg border border-line p-3 text-sm"
                >
                  <p className="font-medium text-fg">
                    Member {index + 2}: {member.name}
                  </p>
                  <p className="text-fg-muted">
                    {[
                      member.phone,
                      member.email,
                      member.university,
                      AFFILIATION_LABELS[member.affiliation],
                      member.cnic && `CNIC ${maskCnic(member.cnic)}`,
                      member.inGameId && `ID: ${member.inGameId}`,
                    ]
                      .filter(Boolean)
                      .join(' · ')}
                  </p>
                </li>
              ))}
            </ul>
            {record.team.captainInGameId && (
              <p className="mt-3 text-sm text-fg-muted">
                Captain in-game ID: {record.team.captainInGameId}
              </p>
            )}
            {record.team.startupName && (
              <div className="mt-3 text-sm">
                <p className="font-medium text-fg">{record.team.startupName}</p>
                <p className="text-fg-muted">{record.team.startupDescription}</p>
              </div>
            )}
            {!record.team.startupName && record.team.startupDescription && (
              <p className="mt-3 text-sm text-fg-muted">{record.team.startupDescription}</p>
            )}
            {record.team.prototypeLink && (
              <p className="mt-2 text-sm text-fg-muted">
                Prototype link: <span className="break-all">{record.team.prototypeLink}</span>
              </p>
            )}
            {record.pitch && (
              <div className="mt-3 text-sm">
                <p className="font-medium text-fg">
                  Pitch files{record.isDemo ? ' (not stored in demo)' : ''}
                </p>
                <ul className="mt-1 list-disc space-y-1 pl-5 text-fg-muted">
                  <li>
                    Deck: {record.pitch.deck.name} ({formatBytes(record.pitch.deck.size)})
                    {!record.isDemo && (
                      <PitchFileLink
                        id={record.id}
                        index={0}
                        name={record.pitch.deck.name}
                        label="pitch deck"
                      />
                    )}
                  </li>
                  {record.pitch.visuals.map((file, index) => (
                    <li key={file.name}>
                      Visual: {file.name} ({formatBytes(file.size)})
                      {!record.isDemo && (
                        <PitchFileLink
                          id={record.id}
                          index={index + 1}
                          name={file.name}
                          label="product visual"
                        />
                      )}
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </Section>
        )}

        {Object.keys(record.extras).length > 0 && (
          <Section title="Competition details">
            <dl className="grid gap-4">
              {record.extras.gamingHandle && (
                <Field label="In-game handle" value={record.extras.gamingHandle} />
              )}
              {record.extras.munExperience && (
                <Field label="Prior MUN experience" value={record.extras.munExperience} />
              )}
              {record.extras.munPortfolioPreference && (
                <Field label="Portfolio preference" value={record.extras.munPortfolioPreference} />
              )}
            </dl>
          </Section>
        )}

        <Section title="Fee snapshot">
          {record.quote.lines.length > 0 ? (
            <QuoteBreakdown quote={record.quote} />
          ) : (
            <p className="text-fg">Total: {formatPKR(record.quote.total)}</p>
          )}
          {record.quote.discount && (
            <dl className="mt-3 grid gap-4 sm:grid-cols-2">
              <Field
                label="Discount code"
                value={<span className="font-mono">{record.quote.discount.code}</span>}
              />
              <Field
                label="Terms when applied"
                value={`${describeCouponValue(record.quote.discount)} off ${formatPKR(record.quote.discount.eligibleSubtotal)} eligible; ${formatPKR(record.quote.discount.discount)} discount`}
              />
            </dl>
          )}
          <p className="mt-2 text-xs text-fg-subtle">
            Recorded at submission (config version {record.quote.configVersion}); later fee or
            coupon edits do not change it.
          </p>
          {record.quote.requiresPolicyApproval && (
            <Notice tone="warning" className="mt-3" title="Depends on an unconfirmed policy">
              {record.quote.notices.join(' ') ||
                'Team DJ Night ticket coverage has not been confirmed.'}
            </Notice>
          )}
        </Section>

        <Section title="Status history">
          <ol className="space-y-3">
            {record.history.map((entry) => (
              <li key={`${entry.status}-${entry.at}`} className="flex gap-3 text-sm">
                <StatusBadge status={entry.status} />
                <div>
                  <p className="text-fg">
                    {REGISTRATION_STATUS_LABELS[entry.status]} by {entry.actor}
                  </p>
                  <p className="text-fg-subtle">{formatPktTimestamp(entry.at)} PKT</p>
                  {entry.note && <p className="mt-1 text-fg-muted">Reason: {entry.note}</p>}
                </div>
              </li>
            ))}
          </ol>
          <h3 className="mt-6 text-sm font-semibold text-fg">
            {record.isDemo ? 'Email events' : 'Notifications'}
          </h3>
          {!record.isDemo ? (
            <p className="mt-2 text-sm text-fg-subtle">
              The website sends no messages. Contact the participant by email or WhatsApp.
            </p>
          ) : emailEvents.length === 0 ? (
            <p className="mt-2 text-sm text-fg-subtle">None recorded.</p>
          ) : (
            <ul className="mt-2 space-y-2">
              {emailEvents.map((event) => (
                <li key={event.id} className="flex items-start gap-2 text-sm text-fg-muted">
                  <Mail aria-hidden className="mt-0.5 size-4 shrink-0 text-cyan" />
                  <span>
                    {EMAIL_LABELS[event.type]} → {event.to} · {formatPktTimestamp(event.at)} PKT ·{' '}
                    <span className="text-fg-subtle">simulated, not sent</span>
                  </span>
                </li>
              ))}
            </ul>
          )}
        </Section>
      </div>

      <Dialog
        open={dialog === 'approve'}
        title="Approve this payment?"
        description={`${p.fullName}'s registration will be confirmed and keep its place. This cannot be undone here.`}
        onClose={() => setDialog(null)}
        footer={
          <>
            <Button variant="ghost" onClick={() => setDialog(null)}>
              Cancel
            </Button>
            <Button
              disabled={busy}
              onClick={() => void decide()}
              leadingIcon={<Check aria-hidden className="size-4" />}
            >
              Confirm approval
            </Button>
          </>
        }
      />
      <Dialog
        open={dialog === 'reject'}
        title="Reject this payment?"
        description="The registration will be rejected, its seat and clash lock released. The reason is kept in the status history."
        onClose={() => {
          setDialog(null);
          setReasonError(undefined);
        }}
        footer={
          <>
            <Button variant="ghost" onClick={() => setDialog(null)}>
              Cancel
            </Button>
            <Button
              variant="danger"
              disabled={busy}
              onClick={() => void decide()}
              leadingIcon={<X aria-hidden className="size-4" />}
            >
              Confirm rejection
            </Button>
          </>
        }
      >
        <TextAreaField
          path="reason"
          label="Reason for rejection"
          value={reason}
          onValueChange={setReason}
          error={reasonError}
          hint="For example: no payment with this transaction ID in the statement."
        />
      </Dialog>
    </div>
  );
}
