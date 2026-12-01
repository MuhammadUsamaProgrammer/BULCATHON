import { describe, expect, it } from 'vitest';
import { getCountdownTarget, getEventTiming, parseTimestamp } from './eventDate';
import type { EventDate } from './types';

const base: EventDate = {
  proposedDate: '2026-12-17',
  confirmed: false,
  startsAt: null,
  endsAt: null,
  timeZone: 'Asia/Karachi',
  unconfirmedLabel: 'Date to be announced',
};

describe('event timing', () => {
  it('shows the placeholder and no countdown while unconfirmed, even with a start time', () => {
    const date = { ...base, startsAt: '2026-12-17T09:00:00+05:00' };
    expect(getEventTiming(date)).toEqual({ state: 'unconfirmed', label: 'Date to be announced' });
    expect(getCountdownTarget(date)).toBeNull();
  });

  it('shows a confirmed date without a countdown when the start time is unknown', () => {
    const timing = getEventTiming({ ...base, confirmed: true });
    expect(timing).toEqual({ state: 'date_only', label: 'Thursday, 17 December 2026' });
    expect(getCountdownTarget({ ...base, confirmed: true })).toBeNull();
  });

  it('counts down to a confirmed, offset-qualified start time', () => {
    const date = { ...base, confirmed: true, startsAt: '2026-12-17T09:00:00+05:00' };
    const now = new Date('2026-12-01T00:00:00Z');
    expect(getEventTiming(date, now).state).toBe('upcoming');
    expect(getCountdownTarget(date, now)?.toISOString()).toBe('2026-12-17T04:00:00.000Z');
  });

  it('reports live and ended states instead of negative countdowns', () => {
    const date = {
      ...base,
      confirmed: true,
      startsAt: '2026-12-17T09:00:00+05:00',
      endsAt: '2026-12-17T18:00:00+05:00',
    };
    expect(getEventTiming(date, new Date('2026-12-17T06:00:00Z')).state).toBe('live');
    expect(getEventTiming(date, new Date('2026-12-17T14:00:00Z')).state).toBe('ended');
    expect(getCountdownTarget(date, new Date('2026-12-18T00:00:00Z'))).toBeNull();
  });

  it('ends a start-only event 24 hours after it begins', () => {
    const date = { ...base, confirmed: true, startsAt: '2026-12-17T09:00:00+05:00' };
    expect(getEventTiming(date, new Date('2026-12-18T05:00:00Z')).state).toBe('ended');
  });

  it('rejects ambiguous or malformed timestamps', () => {
    expect(parseTimestamp('2026-12-17T09:00:00')).toBeNull();
    expect(parseTimestamp('not-a-date+05:00')).toBeNull();
    expect(parseTimestamp(null)).toBeNull();
    expect(parseTimestamp('2026-12-17T09:00:00Z')).not.toBeNull();
  });
});
