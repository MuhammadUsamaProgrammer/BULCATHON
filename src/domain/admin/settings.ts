import { parseTimestamp } from '../eventDate';
import type { CompetitionId, EventContent } from '../types';

/** Pakistan Standard Time has no daylight saving; the offset is fixed. */
const PKT_OFFSET = '+05:00';

/** `2026-12-10T23:59` (entered in Asia/Karachi) → `2026-12-10T23:59:00+05:00`. */
export function karachiLocalToIso(local: string): string | null {
  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(local)) return null;
  const iso = `${local}:00${PKT_OFFSET}`;
  return parseTimestamp(iso) ? iso : null;
}

/** ISO timestamp → `YYYY-MM-DDTHH:mm` in Asia/Karachi, for datetime-local inputs. */
export function isoToKarachiLocal(iso: string | null): string {
  const date = parseTimestamp(iso);
  if (!date) return '';
  const shifted = new Date(date.getTime() + 5 * 60 * 60 * 1000);
  return shifted.toISOString().slice(0, 16);
}

export interface CompetitionSettings {
  registrationOpen: boolean;
  cap: number | null;
  /** Per-competition deadline, ISO-8601 in PKT; `null` = none (D13). */
  deadline?: string | null;
}

export interface RegistrationSettingsUpdate {
  globalOpen: boolean;
  deadline: string | null;
  competitions: Partial<Record<CompetitionId, CompetitionSettings>>;
}

export function settingsFromContent(content: EventContent): RegistrationSettingsUpdate {
  return {
    globalOpen: content.registration.globalOpen,
    deadline: content.registration.deadline,
    competitions: Object.fromEntries(
      content.competitions.map((competition) => [
        competition.id,
        {
          registrationOpen: competition.registrationOpen,
          cap: competition.capacity.cap,
          deadline: competition.registrationDeadline ?? null,
        },
      ]),
    ),
  };
}

/**
 * Validates organizer settings. A cap may never drop below the entries that
 * already hold seats (pending + confirmed).
 */
export function validateSettingsUpdate(
  content: EventContent,
  update: RegistrationSettingsUpdate,
  activeHolds: (id: CompetitionId) => number,
): Record<string, string> {
  const errors: Record<string, string> = {};
  if (update.deadline !== null && !parseTimestamp(update.deadline)) {
    errors.deadline = 'Enter a valid date and time.';
  }
  for (const competition of content.competitions) {
    const settings = update.competitions[competition.id];
    if (settings?.deadline && !parseTimestamp(settings.deadline)) {
      errors[`deadline.${competition.id}`] = 'Enter a valid date and time.';
    }
    if (!settings || settings.cap === null) continue;
    if (!Number.isInteger(settings.cap) || settings.cap < 1) {
      errors[`cap.${competition.id}`] =
        'Use a whole number of at least 1, or leave empty for no cap.';
      continue;
    }
    const held = activeHolds(competition.id);
    if (settings.cap < held) {
      errors[`cap.${competition.id}`] =
        `${held} ${held === 1 ? 'entry already holds a seat' : 'entries already hold seats'}; the cap cannot be lower.`;
    }
  }
  return errors;
}

/**
 * Applies validated settings to content. These settings do not affect fees, so
 * the fee config version (used to detect price changes mid-registration) is kept.
 */
export function applySettingsUpdate(
  content: EventContent,
  update: RegistrationSettingsUpdate,
): EventContent {
  return {
    ...content,
    registration: {
      ...content.registration,
      globalOpen: update.globalOpen,
      deadline: update.deadline,
    },
    competitions: content.competitions.map((competition) => {
      const settings = update.competitions[competition.id];
      if (!settings) return competition;
      return {
        ...competition,
        registrationOpen: settings.registrationOpen,
        registrationDeadline: settings.deadline ?? null,
        capacity: { ...competition.capacity, cap: settings.cap },
      };
    }),
  };
}
