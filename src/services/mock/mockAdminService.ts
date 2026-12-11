import { exportFileName, exportRegistrationsCsv } from '@/domain/admin/export';
import {
  countByStatus,
  matchesCompetitionFilter,
  queryRegistrations,
} from '@/domain/admin/registrations';
import {
  applySettingsUpdate,
  settingsFromContent,
  validateSettingsUpdate,
} from '@/domain/admin/settings';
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

    async exportRegistrations(scope) {
      const denied = requireSession<never>();
      if (denied) return denied;
      const state = store.getState();
      const competition =
        scope === 'all' || scope === 'social'
          ? null
          : (state.content.competitions.find((candidate) => candidate.id === scope) ?? null);
      if (scope !== 'all' && scope !== 'social' && !competition) {
        return fail('not_found', 'Competition not found.');
      }
      const rows = state.registrations
        .filter((record) => matchesCompetitionFilter(record, scope))
        .sort((a, b) => a.createdAt.localeCompare(b.createdAt));
      return ok({
        fileName: exportFileName(scope === 'social' ? 'social-tickets' : scope, store.now()),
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

    subscribe: (listener) => store.subscribe(listener),
  };
}
