import { ArrowLeft, ArrowRight, LoaderCircle, RotateCcw, Send } from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import { Link } from 'react-router';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Notice } from '@/components/ui/Notice';
import { findCompetitionBySlug } from '@/domain/content';
import { ZERO_PAYABLE_MESSAGE } from '@/domain/registration/coupons';
import { quoteRegistration, socialAddOnOffer } from '@/domain/registration/fees';
import { buildRegistrationRequest, type RegistrationDraft } from '@/domain/registration/request';
import type { FileMeta, Quote, QuoteInput } from '@/domain/registration/types';
import { type FieldErrors, validatePayment } from '@/domain/registration/validation';
import {
  getCompetitionRegistrationStatus,
  getGlobalRegistrationStatus,
} from '@/domain/registrationStatus';
import type { Competition, CompetitionId } from '@/domain/types';
import { useAvailability } from '@/hooks/useAvailability';
import { useEventContent } from '@/hooks/useEventContent';
import { useServices } from '@/hooks/useServices';
import type { ServiceError, SubmissionReceipt } from '@/services/contracts';
import { Stepper } from './Stepper';
import { CompetitionStep } from './steps/CompetitionStep';
import { ConfirmationStep } from './steps/ConfirmationStep';
import { FeeSummaryStep } from './steps/FeeSummaryStep';
import { ParticipantTypeStep } from './steps/ParticipantTypeStep';
import { PaymentStep } from './steps/PaymentStep';
import { PersonalDetailsStep } from './steps/PersonalDetailsStep';
import { SocialTicketStep } from './steps/SocialTicketStep';
import {
  type DraftAction,
  initialDraftFor,
  nextStep,
  previousStep,
  selectedMemberTickets,
  STEPS,
  type StepId,
  updateDraft,
  validateStep,
} from './wizardModel';

const toMeta = (file: File | null): FileMeta | null =>
  file ? { name: file.name, size: file.size, type: file.type } : null;

const STEP_DESCRIPTIONS: Partial<Record<StepId, string>> = {
  type: 'Tell us how you are taking part.',
  personal: 'Your details are used for your registration and status updates.',
  competition: 'Pick one competition and add any details it needs.',
  social: 'DJ Night ticket options for your registration.',
  summary: 'Check everything before payment.',
  payment: 'Submit your payment evidence.',
};

export interface RegistrationWizardProps {
  preselectedCompetitionId: CompetitionId | null;
  preselectSocial: boolean;
}

export function RegistrationWizard({
  preselectedCompetitionId,
  preselectSocial,
}: RegistrationWizardProps) {
  const { content } = useEventContent();
  const services = useServices();
  const availability = useAvailability();

  const preselected = findCompetitionBySlug(content, preselectedCompetitionId);
  const initialDraft = useCallback(
    (): RegistrationDraft =>
      initialDraftFor(content, {
        preselectedCompetitionId: preselected?.id ?? null,
        preselectDjNight: preselectSocial,
      }),
    [content, preselected?.id, preselectSocial],
  );
  const [draft, setDraft] = useState<RegistrationDraft>(initialDraft);
  const [step, setStep] = useState<StepId>('type');
  const [maxReached, setMaxReached] = useState(0);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [blockingMessages, setBlockingMessages] = useState<string[]>([]);
  const [notice, setNotice] = useState<string | null>(null);
  const [pitchDeck, setPitchDeck] = useState<File | null>(null);
  const [productVisuals, setProductVisuals] = useState<File[]>([]);
  const [screenshot, setScreenshot] = useState<File | null>(null);
  const [acknowledged, setAcknowledged] = useState<{ total: number; configVersion: number } | null>(
    null,
  );
  const [acceptChange, setAcceptChange] = useState(false);
  const [busy, setBusy] = useState<'idle' | 'checking' | 'submitting'>('idle');
  const [submitError, setSubmitError] = useState<ServiceError | null>(null);
  const [receipt, setReceipt] = useState<SubmissionReceipt | null>(null);
  /** Server-priced quote for the applied code, tied to the inputs it was priced for. */
  const [couponQuote, setCouponQuote] = useState<{ key: string; quote: Quote } | null>(null);
  const [couponBusy, setCouponBusy] = useState(false);
  const [couponError, setCouponError] = useState<string | null>(null);

  const headingRef = useRef<HTMLHeadingElement>(null);
  const formRef = useRef<HTMLFormElement>(null);
  const attempt = useRef<{ fingerprint: string; key: string } | null>(null);
  const [focusTarget, setFocusTarget] = useState<{
    kind: 'heading' | 'invalid';
    tick: number;
  } | null>(null);

  const remainingSeats = useCallback(
    (id: CompetitionId) => availability.byId[id]?.remaining,
    [availability.byId],
  );
  const statusFor = useCallback(
    (competition: Competition) =>
      getCompetitionRegistrationStatus(content, competition, remainingSeats(competition.id)),
    [content, remainingSeats],
  );

  const quoteInput = useMemo<QuoteInput | null>(
    () =>
      draft.mode && draft.affiliation
        ? {
            mode: draft.mode,
            affiliation: draft.affiliation,
            competitionId: draft.competitionId,
            socialAddOn: draft.socialAddOn,
            memberSocialAddOns: selectedMemberTickets(draft),
          }
        : null,
    [draft],
  );
  const quoteResult = useMemo(
    () => (quoteInput ? quoteRegistration(content, quoteInput) : null),
    [content, quoteInput],
  );
  const baseQuote = quoteResult?.ok ? quoteResult.quote : null;
  // A discount is shown only while it was priced for exactly these inputs.
  const couponKey =
    draft.couponCode && quoteInput && baseQuote
      ? JSON.stringify([quoteInput, draft.couponCode, baseQuote.configVersion, baseQuote.total])
      : null;
  const couponCurrent = couponKey !== null && couponQuote?.key === couponKey;
  const couponStale = couponKey !== null && !couponCurrent;
  const quote = couponCurrent ? couponQuote.quote : baseQuote;
  const zeroPayableBlocked =
    quote !== null && quote.total === 0 && !content.registration.allowZeroPayable;
  const changedSince =
    acknowledged &&
    quote &&
    (quote.total !== acknowledged.total || quote.configVersion !== acknowledged.configVersion)
      ? acknowledged.total
      : null;

  const previewCoupon = useCallback(
    async (code: string) => {
      if (!quoteInput || !baseQuote) return null;
      setCouponBusy(true);
      const result = await services.registration.previewCoupon({ ...quoteInput, couponCode: code });
      setCouponBusy(false);
      return result;
    },
    [services, quoteInput, baseQuote],
  );

  // When the selection changes after a code was applied, check the code again
  // against the new fee; if it no longer applies, remove it and say why.
  useEffect(() => {
    if (!couponStale || !draft.couponCode || step !== 'summary' || !quoteInput) return;
    const code = draft.couponCode;
    let cancelled = false;
    void services.registration.previewCoupon({ ...quoteInput, couponCode: code }).then((result) => {
      if (cancelled) return;
      if (result.ok) {
        setCouponQuote({ key: couponKey ?? '', quote: result.data });
        return;
      }
      setDraft((current) => ({ ...current, couponCode: null }));
      setCouponQuote(null);
      setCouponError(`Discount code ${code} was removed: ${result.error.message}`);
    });
    return () => {
      cancelled = true;
    };
  }, [couponStale, couponKey, draft.couponCode, step, quoteInput, services]);

  const applyCoupon = async (raw: string) => {
    setCouponError(null);
    const result = await previewCoupon(raw);
    if (!result || !quoteInput || !baseQuote) return;
    if (!result.ok) {
      setCouponError(result.error.message);
      return;
    }
    const code = result.data.discount?.code ?? raw.trim().toUpperCase();
    setDraft((current) => ({ ...current, couponCode: code }));
    setCouponQuote({
      key: JSON.stringify([quoteInput, code, baseQuote.configVersion, baseQuote.total]),
      quote: result.data,
    });
  };

  const removeCoupon = () => {
    setDraft((current) => ({ ...current, couponCode: null }));
    setCouponQuote(null);
    setCouponError(null);
  };

  // Move focus to the step heading on navigation, or to the first invalid field.
  useEffect(() => {
    if (!focusTarget) return;
    if (focusTarget.kind === 'heading') {
      headingRef.current?.focus();
      return;
    }
    const invalid = formRef.current?.querySelector<HTMLElement>('[aria-invalid="true"]');
    if (invalid instanceof HTMLInputElement && invalid.type === 'file') {
      invalid.parentElement?.querySelector<HTMLElement>('[data-file-trigger]')?.focus();
    } else {
      invalid?.focus();
    }
  }, [focusTarget]);

  const dispatch = (action: DraftAction) => {
    const update = updateDraft(content, draft, action);
    if (update.draft.competitionId !== draft.competitionId) {
      // Pitch files belong to the competition they were chosen for.
      setPitchDeck(null);
      setProductVisuals([]);
    }
    setDraft(update.draft);
    if (update.notice) setNotice(update.notice);
  };

  const goTo = (target: StepId) => {
    setStep(target);
    setErrors({});
    setCouponError(null);
    setBlockingMessages([]);
    setSubmitError(null);
    setMaxReached((current) =>
      Math.max(
        current,
        STEPS.findIndex((s) => s.id === target),
      ),
    );
    setFocusTarget({ kind: 'heading', tick: Date.now() });
  };

  const showErrors = (next: FieldErrors, messages: string[] = []) => {
    setErrors(next);
    setBlockingMessages(messages);
    setFocusTarget({ kind: 'invalid', tick: Date.now() });
  };

  const handleNext = async () => {
    if (busy !== 'idle') return;
    const stepErrors = validateStep(step, {
      content,
      draft,
      pitchFiles: {
        deck: toMeta(pitchDeck),
        visuals: productVisuals.map((file) => ({
          name: file.name,
          size: file.size,
          type: file.type,
        })),
      },
      remainingSeats,
    });
    if (step === 'summary' && changedSince !== null && !acceptChange) {
      stepErrors.acknowledgeQuote = 'Please accept the updated total to continue.';
    }
    if (step === 'summary' && couponStale) {
      stepErrors.couponCode = 'Please wait while your discount code is checked.';
    } else if (step === 'summary' && zeroPayableBlocked) {
      stepErrors.couponCode = ZERO_PAYABLE_MESSAGE;
    }
    if (Object.keys(stepErrors).length > 0) {
      // Step errors render inline next to their fields.
      showErrors(stepErrors);
      return;
    }

    if (step === 'competition' || step === 'social') {
      setBusy('checking');
      const result = await services.registration.checkConflicts({
        mode: draft.mode ?? 'competition',
        competitionId: draft.mode === 'social_only' ? null : draft.competitionId,
        participant: draft.participant,
        team: draft.mode === 'competition' ? draft.team : null,
        socialAddOn: draft.mode === 'competition' && draft.socialAddOn,
        memberTicketBuyers:
          draft.mode === 'competition' &&
          draft.affiliation !== null &&
          socialAddOnOffer(content, {
            mode: 'competition',
            affiliation: draft.affiliation,
            competitionId: draft.competitionId,
          }) === 'offer'
            ? draft.team.members.map((member) => member.djNight === true)
            : [],
      });
      setBusy('idle');
      if (result.ok && result.data.length > 0) {
        showErrors({}, result.data);
        return;
      }
    }

    if (step === 'summary' && quote) {
      setAcknowledged({ total: quote.total, configVersion: quote.configVersion });
      setAcceptChange(false);
    }
    setNotice(null);
    goTo(nextStep(step, draft));
  };

  const handleSubmit = async () => {
    if (busy !== 'idle' || !draft.mode || !draft.affiliation) return;
    if (changedSince !== null || !acknowledged) {
      goTo('summary');
      return;
    }
    const paymentErrors = validatePayment(
      draft.sender,
      toMeta(screenshot),
      content.payment.evidence,
    );
    const screenshotMeta = toMeta(screenshot);
    if (Object.keys(paymentErrors).length > 0 || !screenshotMeta) {
      showErrors(paymentErrors);
      return;
    }

    const request = buildRegistrationRequest(
      content,
      draft,
      {
        screenshot: screenshotMeta,
        pitchDeck: toMeta(pitchDeck),
        productVisuals: productVisuals.map((file) => ({
          name: file.name,
          size: file.size,
          type: file.type,
        })),
      },
      acknowledged,
    );
    const fingerprint = JSON.stringify(request);
    if (attempt.current?.fingerprint !== fingerprint) {
      attempt.current = { fingerprint, key: crypto.randomUUID() };
    }

    setBusy('submitting');
    setSubmitError(null);
    const result = await services.registration.submitRegistration(request, attempt.current.key, {
      screenshot,
    });
    setBusy('idle');

    if (result.ok) {
      setReceipt(result.data);
      // Drop file references so previews are revoked; nothing is retained.
      setScreenshot(null);
      setPitchDeck(null);
      setProductVisuals([]);
      goTo('confirmation');
      return;
    }

    const { error } = result;
    if (error.code === 'coupon_invalid') {
      removeCoupon();
      goTo('summary');
      setCouponError(error.message);
      return;
    }
    if (error.code === 'quote_changed') {
      goTo('summary');
      setSubmitError(error);
      return;
    }
    if (error.code === 'validation' && error.fieldErrors) {
      showErrors(error.fieldErrors, [
        ...(error.details ?? []),
        ...Object.entries(error.fieldErrors)
          .filter(([path]) => !path.startsWith('payment.'))
          .map(([, message]) => message),
      ]);
      return;
    }
    setSubmitError(error);
    setFocusTarget({ kind: 'invalid', tick: Date.now() });
  };

  const onFormSubmit = (event: FormEvent) => {
    event.preventDefault();
    void (step === 'payment' ? handleSubmit() : handleNext());
  };

  const restart = () => {
    setDraft(initialDraft());
    setCouponQuote(null);
    setCouponError(null);
    setReceipt(null);
    setAcknowledged(null);
    setMaxReached(0);
    attempt.current = null;
    goTo('type');
  };

  const global = getGlobalRegistrationStatus(content);
  if (!global.open && step !== 'confirmation') {
    return (
      <Notice tone="warning" title="Registration is closed" role="status">
        {global.message} Browse the{' '}
        <Link to="/competitions" className="text-cyan underline">
          competitions
        </Link>{' '}
        for updates.
      </Notice>
    );
  }

  const stepIndex = STEPS.findIndex((candidate) => candidate.id === step);
  const stepTitle = STEPS[stepIndex]?.title ?? '';
  const stepProps = { content, draft, errors, dispatch };

  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-8 lg:grid-cols-[15rem_minmax(0,1fr)] print:block">
      <aside className="print:hidden">
        <Stepper current={step} draft={draft} maxReachedIndex={maxReached} onSelect={goTo} />
      </aside>

      <Card className="p-5 sm:p-8">
        <form
          ref={formRef}
          noValidate
          onSubmit={onFormSubmit}
          aria-labelledby="wizard-step-heading"
        >
          <p className="text-xs font-semibold tracking-[0.2em] text-cyan uppercase print:hidden">
            Step {stepIndex + 1} of {STEPS.length}
          </p>
          <h2
            id="wizard-step-heading"
            ref={headingRef}
            tabIndex={-1}
            className="mt-2 text-2xl font-bold text-fg outline-none sm:text-3xl"
          >
            {step === 'confirmation' ? 'You’re registered' : stepTitle}
          </h2>
          {STEP_DESCRIPTIONS[step] && (
            <p className="mt-2 text-fg-muted">{STEP_DESCRIPTIONS[step]}</p>
          )}

          {step === 'type' && preselected && (
            <Notice tone="info" className="mt-6" title={`Registering for ${preselected.name}`}>
              Choose where you study. Your fee depends on whether you are a BULC student.
            </Notice>
          )}

          {blockingMessages.length > 0 && (
            <div role="alert" className="mt-6">
              <Notice tone="danger" title="Please fix the following">
                <ul className="list-disc space-y-1 pl-5">
                  {blockingMessages.map((message) => (
                    <li key={message}>{message}</li>
                  ))}
                </ul>
              </Notice>
            </div>
          )}

          {submitError && (
            <div role="alert" className="mt-6">
              <Notice
                tone={submitError.code === 'quote_changed' ? 'warning' : 'danger'}
                title={
                  submitError.code === 'unavailable'
                    ? 'Submission failed'
                    : 'We couldn’t complete your registration'
                }
              >
                <p>{submitError.message}</p>
                {submitError.details && (
                  <ul className="mt-2 list-disc space-y-1 pl-5">
                    {submitError.details.map((detail) => (
                      <li key={detail}>{detail}</li>
                    ))}
                  </ul>
                )}
                {submitError.code === 'unavailable' && step === 'payment' && (
                  <Button
                    size="sm"
                    variant="secondary"
                    className="mt-3"
                    onClick={() => void handleSubmit()}
                    leadingIcon={<RotateCcw aria-hidden className="size-4" />}
                  >
                    Retry submission
                  </Button>
                )}
              </Notice>
            </div>
          )}

          <div className="mt-8">
            {step === 'type' && (
              <ParticipantTypeStep
                {...stepProps}
                preselectedCompetitionId={preselected?.id ?? null}
              />
            )}
            {step === 'personal' && <PersonalDetailsStep {...stepProps} />}
            {step === 'competition' && (
              <CompetitionStep
                {...stepProps}
                statusFor={statusFor}
                notice={notice}
                pitchFiles={{
                  deck: pitchDeck,
                  visuals: productVisuals,
                  onDeckChange: setPitchDeck,
                  onVisualsChange: setProductVisuals,
                }}
              />
            )}
            {step === 'social' && <SocialTicketStep {...stepProps} />}
            {step === 'summary' && (
              <FeeSummaryStep
                {...stepProps}
                quote={quote}
                quoteError={quoteResult && !quoteResult.ok ? quoteResult.message : null}
                coupon={{
                  applied: couponCurrent ? (draft.couponCode ?? null) : null,
                  checking: couponBusy || couponStale,
                  error: couponError ?? errors.couponCode ?? null,
                  zeroPayableBlocked,
                  onApply: applyCoupon,
                  onRemove: removeCoupon,
                }}
                changedSince={changedSince}
                acknowledgedChange={acceptChange}
                onAcknowledgeChange={setAcceptChange}
                onEdit={goTo}
              />
            )}
            {step === 'payment' && (
              <PaymentStep
                {...stepProps}
                amount={acknowledged?.total ?? quote?.total ?? 0}
                screenshot={screenshot}
                onScreenshotChange={setScreenshot}
              />
            )}
            {step === 'confirmation' && receipt && (
              <ConfirmationStep
                receipt={receipt}
                onRegisterAnother={restart}
                submissionNotice={
                  content.competitions.find((c) => c.id === receipt.competitionId)?.submissionNotice
                }
              />
            )}
          </div>

          {notice && step !== 'competition' && step !== 'confirmation' && (
            <Notice tone="warning" role="status" className="mt-6">
              {notice}
            </Notice>
          )}

          {step !== 'confirmation' && (
            <div className="mt-10 flex flex-col-reverse gap-3 border-t border-line pt-6 sm:flex-row sm:justify-between print:hidden">
              <Button
                variant="ghost"
                disabled={step === 'type' || busy !== 'idle'}
                onClick={() => goTo(previousStep(step, draft))}
                leadingIcon={<ArrowLeft aria-hidden className="size-4" />}
              >
                Back
              </Button>
              {step === 'payment' ? (
                <Button
                  type="submit"
                  disabled={busy !== 'idle'}
                  aria-busy={busy === 'submitting'}
                  leadingIcon={
                    busy === 'submitting' ? (
                      <LoaderCircle
                        aria-hidden
                        className="size-4 animate-spin motion-reduce:animate-none"
                      />
                    ) : (
                      <Send aria-hidden className="size-4" />
                    )
                  }
                >
                  {busy === 'submitting' ? 'Submitting…' : 'Submit registration'}
                </Button>
              ) : (
                <Button
                  type="submit"
                  disabled={
                    busy !== 'idle' ||
                    (step === 'summary' &&
                      (!quote || couponBusy || couponStale || zeroPayableBlocked))
                  }
                  trailingIcon={
                    busy === 'checking' ? (
                      <LoaderCircle
                        aria-hidden
                        className="size-4 animate-spin motion-reduce:animate-none"
                      />
                    ) : (
                      <ArrowRight aria-hidden className="size-4" />
                    )
                  }
                >
                  {step === 'summary' ? 'Continue to payment' : 'Continue'}
                </Button>
              )}
            </div>
          )}
          <p role="status" aria-live="polite" className="sr-only">
            {busy === 'submitting'
              ? 'Submitting your registration…'
              : busy === 'checking'
                ? 'Checking for existing registrations…'
                : ''}
          </p>
        </form>
      </Card>
    </div>
  );
}
