import type { EventDate } from './types';

export type EventTiming =
  | { state: 'unconfirmed'; label: string }
  | { state: 'date_only'; label: string }
  | { state: 'upcoming'; label: string; startsAt: Date }
  | { state: 'live'; label: string; startsAt: Date }
  | { state: 'ended'; label: string; startsAt: Date };

/** Parses an ISO-8601 timestamp; returns `null` for missing or invalid values. */
export function parseTimestamp(value: string | null): Date | null {
  if (!value) return null;
  // Require an explicit offset or `Z` so the instant is unambiguous.
  if (!/(Z|[+-]\d{2}:\d{2})$/.test(value)) return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

/** Formats a date in the event time zone, e.g. "Thursday, 17 December 2026". */
export function formatEventDate(date: Date, timeZone: EventDate['timeZone']): string {
  return new Intl.DateTimeFormat('en-GB', {
    timeZone,
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(date);
}

/** Formats a timestamp in the event time zone with time, e.g. "17 Dec 2026, 9:00 am PKT". */
export function formatEventDateTime(date: Date, timeZone: EventDate['timeZone']): string {
  return new Intl.DateTimeFormat('en-GB', {
    timeZone,
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
    timeZoneName: 'short',
  }).format(date);
}

/**
 * Resolves what the site may say about the event date.
 *
 * Only a confirmed date with a valid, offset-qualified start timestamp yields a
 * countdown-capable state. A confirmed date without a start time shows the
 * date without a countdown; an unconfirmed date shows its placeholder label.
 */
export function getEventTiming(date: EventDate, now: Date = new Date()): EventTiming {
  if (!date.confirmed) {
    return { state: 'unconfirmed', label: date.unconfirmedLabel };
  }

  const startsAt = parseTimestamp(date.startsAt);
  if (!startsAt) {
    if (date.proposedDate && /^\d{4}-\d{2}-\d{2}$/.test(date.proposedDate)) {
      // Noon UTC keeps the calendar day stable in Asia/Karachi (UTC+5).
      const day = new Date(`${date.proposedDate}T12:00:00Z`);
      return { state: 'date_only', label: formatEventDate(day, date.timeZone) };
    }
    return { state: 'unconfirmed', label: date.unconfirmedLabel };
  }

  const label = formatEventDate(startsAt, date.timeZone);
  const endsAt = parseTimestamp(date.endsAt);

  if (now < startsAt) return { state: 'upcoming', label, startsAt };
  if (endsAt && now >= endsAt) return { state: 'ended', label, startsAt };
  if (!endsAt && now.getTime() - startsAt.getTime() >= 24 * 60 * 60 * 1000) {
    return { state: 'ended', label, startsAt };
  }
  return { state: 'live', label, startsAt };
}

/** Returns the countdown target, or `null` when no countdown may be shown. */
export function getCountdownTarget(date: EventDate, now: Date = new Date()): Date | null {
  const timing = getEventTiming(date, now);
  return timing.state === 'upcoming' ? timing.startsAt : null;
}
