import type { EventDate } from './types';

/**
 * `precision` tells the UI what the countdown target means: `time` is an
 * announced start time; `day` is the start of the event day (00:00 in the event
 * time zone), used while no start time has been announced. A `day` countdown
 * must be labelled as counting to the event day, never as a start time.
 */
export type CountdownPrecision = 'time' | 'day';

export type EventTiming =
  | { state: 'unconfirmed'; label: string }
  | { state: 'upcoming'; label: string; startsAt: Date; precision: CountdownPrecision }
  | { state: 'live'; label: string; startsAt: Date }
  /** On the event day when no start time has been announced. */
  | { state: 'event_day'; label: string }
  | { state: 'ended'; label: string; startsAt: Date };

/** UTC offsets of the supported event time zones (Pakistan has no daylight saving). */
const TIME_ZONE_OFFSETS: Record<EventDate['timeZone'], string> = {
  'Asia/Karachi': '+05:00',
};

const DAY_MS = 24 * 60 * 60 * 1000;

/** Start of a calendar day (YYYY-MM-DD) in the event time zone, or `null`. */
export function startOfEventDay(
  isoDate: string | null,
  timeZone: EventDate['timeZone'],
): Date | null {
  if (!isoDate || !/^\d{4}-\d{2}-\d{2}$/.test(isoDate)) return null;
  return parseTimestamp(`${isoDate}T00:00:00${TIME_ZONE_OFFSETS[timeZone]}`);
}

/** Parses an ISO-8601 timestamp; returns `null` for missing or invalid values. */
export function parseTimestamp(value: string | null): Date | null {
  if (!value) return null;
  // Require an explicit offset or `Z` so the instant is unambiguous.
  if (!/(Z|[+-]\d{2}:\d{2})$/.test(value)) return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

/** Formats a date in the event time zone, e.g. "Wednesday, 16 December 2026". */
export function formatEventDate(date: Date, timeZone: EventDate['timeZone']): string {
  return new Intl.DateTimeFormat('en-GB', {
    timeZone,
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(date);
}

/** Formats a timestamp in the event time zone with time, e.g. "16 Dec 2026, 9:00 am PKT". */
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
 * - Unconfirmed: the placeholder label only.
 * - Confirmed with an announced start time: countdown to that time, then live
 *   and ended states.
 * - Confirmed without a start time: countdown to the start of the event day,
 *   a neutral event-day state during that day, then ended. No time is invented.
 */
export function getEventTiming(date: EventDate, now: Date = new Date()): EventTiming {
  if (!date.confirmed) {
    return { state: 'unconfirmed', label: date.unconfirmedLabel };
  }

  const startsAt = parseTimestamp(date.startsAt);
  if (!startsAt) {
    const dayStart = startOfEventDay(date.proposedDate, date.timeZone);
    if (!dayStart) return { state: 'unconfirmed', label: date.unconfirmedLabel };
    const label = formatEventDate(dayStart, date.timeZone);
    if (now < dayStart) return { state: 'upcoming', label, startsAt: dayStart, precision: 'day' };
    if (now.getTime() - dayStart.getTime() < DAY_MS) return { state: 'event_day', label };
    return { state: 'ended', label, startsAt: dayStart };
  }

  const label = formatEventDate(startsAt, date.timeZone);
  const endsAt = parseTimestamp(date.endsAt);

  if (now < startsAt) return { state: 'upcoming', label, startsAt, precision: 'time' };
  if (endsAt && now >= endsAt) return { state: 'ended', label, startsAt };
  if (!endsAt && now.getTime() - startsAt.getTime() >= DAY_MS) {
    return { state: 'ended', label, startsAt };
  }
  return { state: 'live', label, startsAt };
}

/** Returns the countdown target, or `null` when no countdown may be shown. */
export function getCountdownTarget(date: EventDate, now: Date = new Date()): Date | null {
  const timing = getEventTiming(date, now);
  return timing.state === 'upcoming' ? timing.startsAt : null;
}
