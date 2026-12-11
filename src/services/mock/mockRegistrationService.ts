import { quoteWithCoupon, ZERO_PAYABLE_MESSAGE } from '@/domain/registration/coupons';
import { quoteRegistration } from '@/domain/registration/fees';
import { describeConflict, findRegistrationConflicts } from '@/domain/registration/conflicts';
import { toIdentity } from '@/domain/registration/identity';
import { validateRegistrationRequest } from '@/domain/registration/request';
import type { EmailEvent, RegistrationRecord } from '@/domain/registration/types';
import { submissionIdentities } from '@/domain/registration/validation';
import {
  getCompetitionRegistrationStatus,
  getGlobalRegistrationStatus,
} from '@/domain/registrationStatus';
import type { CompetitionId } from '@/domain/types';
import type { RegistrationService, SubmissionReceipt } from '../contracts/registration';
import { fail, ok, type Result } from '../contracts/result';
import type { DemoStore } from './demoStore';
import { availabilityFor } from './mockContentService';

const ID_ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';

/** Non-sequential, hard-to-guess demo registration ID. */
export function generateDemoRegistrationId(existing: Set<string>): string {
  for (;;) {
    const bytes = crypto.getRandomValues(new Uint8Array(8));
    const suffix = Array.from(bytes, (byte) => ID_ALPHABET[byte % ID_ALPHABET.length]).join('');
    const id = `DEMO-BULC-${suffix}`;
    if (!existing.has(id)) return id;
  }
}

const delay = (ms: number) =>
  ms > 0 ? new Promise<void>((resolve) => setTimeout(resolve, ms)) : Promise.resolve();

export interface MockRegistrationOptions {
  /** Simulated latency for submissions, to exercise loading states. */
  submitLatencyMs?: number;
}

/**
 * Phase 1 registration service. Mirrors the checks a trusted server will run
 * in Phase 2 — validation, re-quote, open state, capacity, conflicts and
 * idempotency — against the in-memory demo store. No network calls are made
 * and no email is sent; email events are recorded as simulated.
 */
export function createMockRegistrationService(
  store: DemoStore,
  options: MockRegistrationOptions = {},
): RegistrationService {
  const competitionName = (id: CompetitionId | null) =>
    store.getState().content.competitions.find((c) => c.id === id)?.name ?? 'a competition';

  return {
    async quoteRegistration(input) {
      const result = quoteRegistration(store.getState().content, input);
      return result.ok ? ok(result.quote) : fail('policy_unresolved', result.message);
    },

    async previewCoupon(input) {
      const state = store.getState();
      const base = quoteRegistration(state.content, input);
      if (!base.ok) return fail('policy_unresolved', base.message);
      const priced = quoteWithCoupon(base.quote, input.couponCode, state.coupons, {
        mode: input.mode,
        affiliation: input.affiliation,
        competitionId: input.competitionId,
        now: store.now(),
        registrations: state.registrations,
      });
      return priced.ok ? ok(priced.quote) : fail('coupon_invalid', priced.message);
    },

    async checkConflicts(input) {
      const state = store.getState();
      const people = [
        toIdentity('You', input.participant.email, input.participant.phone),
        ...(input.team?.members ?? []).map((member, index) =>
          toIdentity(
            `Member ${index + 2} (${member.name.trim() || 'unnamed'})`,
            member.email,
            member.phone,
          ),
        ),
      ];
      const conflicts = findRegistrationConflicts(state.content, state.registrations, {
        mode: input.mode,
        competitionId: input.competitionId,
        buysSocialTicket: input.socialAddOn,
        people,
      });
      return ok(conflicts.map((conflict) => describeConflict(conflict, competitionName)));
    },

    async submitRegistration(request, idempotencyKey): Promise<Result<SubmissionReceipt>> {
      await delay(options.submitLatencyMs ?? 0);
      const fingerprint = JSON.stringify(request);
      const previous = store.getState().submissions[idempotencyKey];

      // Idempotent retry: same key and payload returns the original result.
      if (previous) {
        if (previous.fingerprint !== fingerprint) {
          return fail(
            'conflict',
            'This submission was already used with different details. Please start again.',
          );
        }
        const existing = store
          .getState()
          .registrations.find((r) => r.id === previous.registrationId);
        if (existing) return ok(toReceipt(existing, competitionName));
      }

      if (store.getState().failNextSubmissions > 0) {
        store.setState((state) => ({
          ...state,
          failNextSubmissions: state.failNextSubmissions - 1,
        }));
        return fail(
          'unavailable',
          'We couldn’t reach the registration service (simulated network error). Nothing was submitted — please try again.',
        );
      }

      const state = store.getState();
      const { content } = state;
      const now = store.now();

      const validation = validateRegistrationRequest(content, request);
      if (validation.problems.length || Object.keys(validation.fieldErrors).length) {
        return fail('validation', 'Some details need attention before you can submit.', {
          details: validation.problems,
          fieldErrors: validation.fieldErrors,
        });
      }

      if (request.mode === 'competition' && request.competitionId) {
        const competition = content.competitions.find((c) => c.id === request.competitionId);
        const remaining = availabilityFor(state, request.competitionId)?.remaining;
        const status = competition
          ? getCompetitionRegistrationStatus(content, competition, remaining, now)
          : getGlobalRegistrationStatus(content, now);
        if (!status.open) {
          return fail(status.reason === 'sold_out' ? 'sold_out' : 'closed', status.message);
        }
      } else {
        const status = getGlobalRegistrationStatus(content, now);
        if (!status.open) return fail('closed', status.message);
      }

      const quoted = quoteRegistration(content, {
        mode: request.mode,
        affiliation: request.affiliation,
        competitionId: request.competitionId,
        socialAddOn: request.socialAddOn,
        memberAffiliations: request.team?.members.map((member) => member.affiliation),
      });
      if (!quoted.ok) return fail('policy_unresolved', quoted.message);
      // Re-validate the code at submission with authoritative prices and usage.
      let quote = quoted.quote;
      if (request.couponCode) {
        const priced = quoteWithCoupon(quote, request.couponCode, state.coupons, {
          mode: request.mode,
          affiliation: request.affiliation,
          competitionId: request.competitionId,
          now,
          registrations: state.registrations,
        });
        if (!priced.ok) {
          return fail('coupon_invalid', `${priced.message} It has been removed from your total.`);
        }
        quote = priced.quote;
      }
      if (quote.total === 0 && !content.registration.allowZeroPayable) {
        return fail('policy_unresolved', ZERO_PAYABLE_MESSAGE);
      }
      if (
        quote.total !== request.acknowledgedQuote.total ||
        quote.configVersion !== request.acknowledgedQuote.configVersion
      ) {
        return fail(
          'quote_changed',
          'The fee changed while you were registering. Please review the updated amount.',
        );
      }

      const conflicts = findRegistrationConflicts(content, state.registrations, {
        mode: request.mode,
        competitionId: request.competitionId,
        buysSocialTicket: request.socialAddOn,
        people: submissionIdentities(request.participant, request.team),
      });
      if (conflicts.length) {
        return fail('duplicate', 'This registration conflicts with an existing one.', {
          details: [
            ...new Set(conflicts.map((conflict) => describeConflict(conflict, competitionName))),
          ],
        });
      }

      const id = generateDemoRegistrationId(new Set(state.registrations.map((r) => r.id)));
      const at = now.toISOString();
      const record: RegistrationRecord = {
        id,
        createdAt: at,
        mode: request.mode,
        affiliation: request.affiliation,
        competitionId: request.competitionId,
        participant: request.participant,
        studentIdFile: null,
        team: request.team,
        pitch: request.pitch,
        extras: request.extras,
        socialEntitlement: quote.socialEntitlement,
        // Immutable snapshot, including any discount terms.
        quote,
        payment: { ...request.payment, transactionId: null },
        status: 'pending_verification',
        history: [{ status: 'pending_verification', at, actor: 'Registrant', note: null }],
        isDemo: true,
      };
      const email: EmailEvent = {
        id: `${id}:registration_received`,
        type: 'registration_received',
        registrationId: id,
        to: request.participant.email,
        at,
        delivery: 'simulated',
      };

      store.setState((current) => ({
        ...current,
        registrations: [...current.registrations, record],
        emailEvents: [...current.emailEvents, email],
        submissions: {
          ...current.submissions,
          [idempotencyKey]: { fingerprint, registrationId: id },
        },
      }));

      return ok(toReceipt(record, competitionName));
    },
  };
}

function toReceipt(
  record: RegistrationRecord,
  competitionName: (id: CompetitionId | null) => string,
): SubmissionReceipt {
  return {
    registrationId: record.id,
    competitionId: record.competitionId,
    itemLabel:
      record.mode === 'social_only'
        ? 'DJ Night ticket only'
        : competitionName(record.competitionId),
    amount: record.quote.total,
    status: record.status,
    emailTo: record.participant.email,
    emailDelivery: 'simulated',
    isDemo: true,
  };
}
