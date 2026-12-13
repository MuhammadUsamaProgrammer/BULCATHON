import {
  exportDjNightGuestsCsv,
  exportFileName,
  exportRegistrationsCsv,
  matchesExportScope,
} from '@/domain/admin/export';
import { countByStatus, queryRegistrations } from '@/domain/admin/registrations';
import {
  applySettingsUpdate,
  settingsFromContent,
  validateSettingsUpdate,
} from '@/domain/admin/settings';
import {
  type Coupon,
  type CouponAction,
  type CouponFormat,
  normalizeCouponCode,
  summarizeCoupon,
  validateCoupon,
} from '@/domain/registration/coupons';
import { djNightGuestList } from '@/domain/registration/djTickets';
import { canTransition } from '@/domain/registration/status';
import type { EmailEvent, RegistrationRecord } from '@/domain/registration/types';
import { REGISTRATION_STATUS_LABELS } from '@/domain/registration/types';
import type { AdminService, CompetitionBreakdown } from '../contracts/admin';
import type { AuthService } from '../contracts/auth';
import type { CompetitionAvailability } from '../contracts/content';
import { fail, ok, type Result } from '../contracts/result';
import type { DemoStore } from './demoStore';
import { availabilityFor, countHolds } from './mockContentService';

const MAX_REASON = 300;

/** Phase 1 demo sign-in. Clearly labelled; never deploy as real authentication. */
export function createMockAuthService(store: DemoStore): AuthService {
  return {
    getSession: () => store.getState().adminSession,
    async signInDemo() {
      const session = {
        displayName: 'Demo organizer',
        role: 'demo_organizer' as const,
        isDemo: true as const,
      };
      store.setState((state) => ({ ...state, adminSession: session }));
      return ok(session);
    },
    async signOut() {
      store.setState((state) => ({ ...state, adminSession: null }));
    },
    subscribe: (listener) => store.subscribe(listener),
  };
}

/**
 * Phase 1 organizer operations over the demo store. Mirrors the rules a
 * Phase 2 server transaction must enforce: session required, valid status
 * transitions only, one email event per decision and capacity released on
 * rejection (rejected entries no longer count as holds).
 */
export function createMockAdminService(store: DemoStore): AdminService {
  const requireSession = <T>(): Result<T> | null =>
    store.getState().adminSession
      ? null
      : fail('unauthorized', 'Please sign in to the organizer demo.');

  return {
    async getDashboardSummary() {
      const denied = requireSession<never>();
      if (denied) return denied;
      const state = store.getState();
      const breakdown: CompetitionBreakdown[] = [
        ...state.content.competitions.map((competition) => ({
          id: competition.id,
          label: competition.shortName,
          counts: countByStatus(
            state.registrations.filter((r) => r.competitionId === competition.id),
          ),
        })),
        {
          id: 'social' as const,
          label: 'DJ Night ticket only',
          counts: countByStatus(state.registrations.filter((r) => r.mode === 'social_only')),
        },
      ];
      return ok({
        counts: countByStatus(state.registrations),
        breakdown,
        capped: state.content.competitions
          .filter((competition) => competition.capacity.cap !== null)
          .map((competition) => availabilityFor(state, competition.id))
          .filter((entry): entry is CompetitionAvailability => entry !== undefined),
        simulatedEmails: state.emailEvents.length,
        isDemo: true,
      });
    },

    async listRegistrations(query) {
      const denied = requireSession<never>();
      if (denied) return denied;
      return ok(queryRegistrations(store.getState().registrations, query));
    },

    async getRegistration(id) {
      const denied = requireSession<never>();
      if (denied) return denied;
      const state = store.getState();
      const record = state.registrations.find((candidate) => candidate.id === id);
      if (!record) return fail('not_found', 'Registration not found.');
      return ok({
        record,
        emailEvents: state.emailEvents.filter((event) => event.registrationId === id),
      });
    },

    async verifyPayment(id, decision): Promise<Result<RegistrationRecord>> {
      const denied = requireSession<never>();
      if (denied) return denied;
      const state = store.getState();
      const record = state.registrations.find((candidate) => candidate.id === id);
      if (!record) return fail('not_found', 'Registration not found.');

      const target = decision.decision === 'approve' ? 'confirmed' : 'rejected';
      if (!canTransition(record.status, target)) {
        return fail(
          'conflict',
          `This registration is already ${REGISTRATION_STATUS_LABELS[record.status].toLowerCase()}; it can no longer be changed here.`,
        );
      }
      let note: string | null = null;
      if (decision.decision === 'reject') {
        note = decision.reason.trim();
        if (!note) {
          return fail('validation', 'A reason is required to reject a payment.', {
            fieldErrors: { reason: 'Enter a reason for the participant and other organizers.' },
          });
        }
        if (note.length > MAX_REASON) {
          return fail('validation', `Keep the reason under ${MAX_REASON} characters.`, {
            fieldErrors: { reason: `Keep the reason under ${MAX_REASON} characters.` },
          });
        }
      }

      const at = store.now().toISOString();
      const actor = state.adminSession?.displayName ?? 'Organizer';
      const updated: RegistrationRecord = {
        ...record,
        status: target,
        history: [...record.history, { status: target, at, actor, note }],
      };
      const type = target === 'confirmed' ? 'registration_confirmed' : 'registration_rejected';
      const email: EmailEvent = {
        // Deterministic per decision, so a repeated action cannot queue two emails.
        id: `${id}:${type}`,
        type,
        registrationId: id,
        to: record.participant.email,
        at,
        delivery: 'simulated',
      };
      store.setState((current) => ({
        ...current,
        registrations: current.registrations.map((candidate) =>
          candidate.id === id ? updated : candidate,
        ),
        emailEvents: current.emailEvents.some((event) => event.id === email.id)
          ? current.emailEvents
          : [...current.emailEvents, email],
      }));
      return ok(updated);
    },

    async getDjNightGuests() {
      const denied = requireSession<never>();
      if (denied) return denied;
      return ok(djNightGuestList(store.getState().registrations));
    },

    async exportRegistrations(scope) {
      const denied = requireSession<never>();
      if (denied) return denied;
      const state = store.getState();
      const crossCutting = scope === 'all' || scope === 'social' || scope === 'dj-night';
      const competition = crossCutting
        ? null
        : (state.content.competitions.find((candidate) => candidate.id === scope) ?? null);
      if (!crossCutting && !competition) {
        return fail('not_found', 'Competition not found.');
      }
      const rows = state.registrations
        .filter((record) => matchesExportScope(record, scope))
        .sort((a, b) => a.createdAt.localeCompare(b.createdAt));
      const fileScope =
        scope === 'social'
          ? 'dj-night-tickets-only'
          : scope === 'dj-night'
            ? 'dj-night-guests'
            : scope;
      if (scope === 'dj-night') {
        return ok({
          fileName: exportFileName(fileScope, store.now()),
          ...exportDjNightGuestsCsv(rows),
        });
      }
      return ok({
        fileName: exportFileName(fileScope, store.now()),
        csv: exportRegistrationsCsv(rows, competition),
        rowCount: rows.length,
      });
    },

    async getRegistrationSettings() {
      const denied = requireSession<never>();
      if (denied) return denied;
      return ok(settingsFromContent(store.getState().content));
    },

    async updateRegistrationSettings(update) {
      const denied = requireSession<never>();
      if (denied) return denied;
      const state = store.getState();
      const errors = validateSettingsUpdate(state.content, update, (id) => {
        const { pending, confirmed } = countHolds(state, id);
        return pending + confirmed;
      });
      if (Object.keys(errors).length > 0) {
        return fail('validation', 'Some settings need attention.', { fieldErrors: errors });
      }
      store.setState((current) => ({
        ...current,
        content: applySettingsUpdate(current.content, update),
      }));
      return ok(settingsFromContent(store.getState().content));
    },

    async listCoupons() {
      const denied = requireSession<never>();
      if (denied) return denied;
      const state = store.getState();
      const now = store.now();
      return ok(state.coupons.map((coupon) => summarizeCoupon(coupon, state.registrations, now)));
    },

    async saveCoupon(input, existingCode) {
      const denied = requireSession<never>();
      if (denied) return denied;
      const state = store.getState();
      const now = store.now();
      const code = normalizeCouponCode(input.code) ?? input.code.trim().toUpperCase();
      const existing =
        existingCode === null ? null : state.coupons.find((coupon) => coupon.code === existingCode);
      if (existingCode !== null && !existing) return fail('not_found', 'Coupon not found.');
      if (existing?.archived) {
        return fail('conflict', 'Archived coupons cannot be edited.');
      }
      if (existing && code !== existing.code) {
        return fail('validation', 'The code cannot be changed after the coupon is created.', {
          fieldErrors: { code: 'The code cannot be changed. Archive it and create a new one.' },
        });
      }
      const at = now.toISOString();
      const actor = state.adminSession?.displayName ?? 'Organizer';
      const candidate: Coupon = {
        ...input,
        code,
        note: input.note.trim(),
        archived: false,
        createdAt: existing?.createdAt ?? at,
        updatedAt: at,
        history: [
          ...(existing?.history ?? []),
          { action: existing ? 'edited' : 'created', at, actor },
        ],
      };
      const formats: CouponFormat[] = [
        ...state.content.competitions.map((competition) => competition.id),
        'dj-only',
      ];
      const errors = validateCoupon(
        candidate,
        state.coupons.filter((coupon) => coupon.code !== existing?.code),
        formats,
      );
      const summary = summarizeCoupon(candidate, state.registrations, now);
      if (
        !errors.maxRedemptions &&
        candidate.maxRedemptions !== null &&
        candidate.maxRedemptions < summary.uses
      ) {
        errors.maxRedemptions = `${summary.uses} registrations already use this code; the limit cannot be lower.`;
      }
      if (Object.keys(errors).length > 0) {
        return fail('validation', 'Some coupon details need attention.', { fieldErrors: errors });
      }
      store.setState((current) => ({
        ...current,
        coupons: existing
          ? current.coupons.map((coupon) => (coupon.code === existing.code ? candidate : coupon))
          : [...current.coupons, candidate],
      }));
      return ok(summary);
    },

    async setCouponEnabled(code, enabled) {
      return changeCoupon(code, enabled ? 'enabled' : 'disabled', (coupon) => ({
        ...coupon,
        enabled,
      }));
    },

    async archiveCoupon(code) {
      return changeCoupon(code, 'archived', (coupon) => ({
        ...coupon,
        enabled: false,
        archived: true,
      }));
    },

    subscribe: (listener) => store.subscribe(listener),
  };

  function changeCoupon(code: string, action: CouponAction, change: (coupon: Coupon) => Coupon) {
    const denied = requireSession<never>();
    if (denied) return Promise.resolve(denied);
    const state = store.getState();
    const coupon = state.coupons.find((candidate) => candidate.code === code);
    if (!coupon) return Promise.resolve(fail('not_found', 'Coupon not found.'));
    if (coupon.archived) {
      return Promise.resolve(fail('conflict', 'This coupon is archived and can no longer change.'));
    }
    const at = store.now().toISOString();
    const actor = state.adminSession?.displayName ?? 'Organizer';
    const updated: Coupon = {
      ...change(coupon),
      updatedAt: at,
      history: [...coupon.history, { action, at, actor }],
    };
    store.setState((current) => ({
      ...current,
      coupons: current.coupons.map((candidate) => (candidate.code === code ? updated : candidate)),
    }));
    return Promise.resolve(ok(summarizeCoupon(updated, state.registrations, store.now())));
  }
}
