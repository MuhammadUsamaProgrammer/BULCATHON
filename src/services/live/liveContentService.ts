import { eventContent } from '@/data/eventContent';
import { applySettingsUpdate, type RegistrationSettingsUpdate } from '@/domain/admin/settings';
import type { CompetitionId, EventContent } from '@/domain/types';
import type { CompetitionAvailability, ContentService } from '../contracts/content';
import { ok, type Result } from '../contracts/result';
import { apiRequest } from './api';

interface PublicConfig {
  liveEnabled: boolean;
  settings: RegistrationSettingsUpdate;
  soldOut: CompetitionId[];
}

export interface LiveContentService extends ContentService {
  /** Latest content, for services that price registrations. */
  current(): Promise<EventContent>;
  refresh(): void;
}

/**
 * Event content in live mode: the published content with the organizers'
 * live settings from the server. If the server cannot be reached, pages still
 * render and registration shows as closed — never as open on stale data.
 */
export function createLiveContentService(
  /** Whether the verified organizer is signed in in this tab (organizer test mode). */
  isOrganizer: () => boolean = () => false,
): LiveContentService {
  let loading: Promise<{ content: EventContent; soldOut: Set<CompetitionId> }> | null = null;
  const listeners = new Set<() => void>();

  const load = () => {
    loading ??= apiRequest<PublicConfig>('/api/public/config').then((result) => {
      if (!result.ok) {
        loading = null; // retry on the next call
        return {
          content: {
            ...eventContent,
            registration: {
              ...eventContent.registration,
              globalOpen: false,
              liveRegistrationEnabled: true,
            },
          },
          soldOut: new Set<CompetitionId>(),
        };
      }
      const merged = applySettingsUpdate(eventContent, result.data.settings);
      return {
        content: {
          ...merged,
          registration: {
            ...merged.registration,
            // The live site never runs the demo form: until the organizers
            // switch submissions on, registration simply shows as closed, so
            // nobody sees the payment account or pays before it opens.
            liveRegistrationEnabled: true,
            globalOpen:
              merged.registration.globalOpen && (result.data.liveEnabled === true || isOrganizer()),
            organizerTestMode: result.data.liveEnabled !== true && isOrganizer(),
          },
        },
        soldOut: new Set(result.data.soldOut),
      };
    });
    return loading;
  };

  const availability = (
    content: EventContent,
    soldOut: Set<CompetitionId>,
    id: CompetitionId,
  ): CompetitionAvailability | null => {
    const competition = content.competitions.find((c) => c.id === id);
    if (!competition) return null;
    // Seat counts are private (F06); only "full" is published.
    return {
      competitionId: id,
      cap: null,
      unit: competition.capacity.unit,
      pending: 0,
      confirmed: 0,
      remaining: soldOut.has(id) ? 0 : null,
      isDemoData: false,
    };
  };

  return {
    async getPublicEventContent(): Promise<Result<EventContent>> {
      return ok(structuredClone((await load()).content));
    },
    async getCompetitionAvailability(id) {
      const { content, soldOut } = await load();
      const entry = availability(content, soldOut, id);
      return entry
        ? ok(entry)
        : { ok: false, error: { code: 'not_found', message: 'Competition not found.' } };
    },
    async listCompetitionAvailability() {
      const { content, soldOut } = await load();
      return ok(
        content.competitions
          .map((c) => availability(content, soldOut, c.id))
          .filter((entry): entry is CompetitionAvailability => entry !== null),
      );
    },
    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    async current() {
      return (await load()).content;
    },
    refresh() {
      loading = null;
      listeners.forEach((listener) => listener());
    },
  };
}
