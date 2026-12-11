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

  it('counts down to the start of a confirmed day when no start time is announced', () => {
    const date = { ...base, proposedDate: '2026-12-16', confirmed: true };
    const before = new Date('2026-12-11T09:00:00Z');
    expect(getEventTiming(date, before)).toEqual({
      state: 'upcoming',
      label: 'Wednesday, 16 December 2026',
      precision: 'day',
      startsAt: new Date('2026-12-15T19:00:00Z'),
    });
    // 00:00 Pakistan time on 16 December.
    expect(getCountdownTarget(date, before)?.toISOString()).toBe('2026-12-15T19:00:00.000Z');
  });

  it('shows a neutral event-day state on the day and ended afterwards, never negative', () => {
    const date = { ...base, proposedDate: '2026-12-16', confirmed: true };
    // 23:59 PKT on 15 Dec: still upcoming.
    expect(getEventTiming(date, new Date('2026-12-15T18:59:00Z')).state).toBe('upcoming');
    // 00:00 and 23:59 PKT on 16 Dec.
    for (const instant of ['2026-12-15T19:00:00Z', '2026-12-16T18:59:00Z']) {
      expect(getEventTiming(date, new Date(instant))).toEqual({
        state: 'event_day',
        label: 'Wednesday, 16 December 2026',
      });
      expect(getCountdownTarget(date, new Date(instant))).toBeNull();
    }
    // 00:00 PKT on 17 Dec.
    expect(getEventTiming(date, new Date('2026-12-16T19:00:00Z')).state).toBe('ended');
    expect(getCountdownTarget(date, new Date('2026-12-16T19:00:00Z'))).toBeNull();
  });

  it('falls back to the placeholder when a confirmed date has no valid calendar day', () => {
    const date = { ...base, proposedDate: '16/12/2026', confirmed: true };
    expect(getEventTiming(date)).toEqual({ state: 'unconfirmed', label: 'Date to be announced' });
  });

  it('counts down to a confirmed, offset-qualified start time', () => {
    const date = { ...base, confirmed: true, startsAt: '2026-12-17T09:00:00+05:00' };
    const now = new Date('2026-12-01T00:00:00Z');
    expect(getEventTiming(date, now)).toMatchObject({ state: 'upcoming', precision: 'time' });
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
