import { describe, expect, it, vi } from 'vitest';
import { eventContent } from '@/data/eventContent';
import { computeRemaining } from '@/domain/capacity';
import { record } from '@/tests/registrationFactory';
import { createMockServices } from './index';

describe('computeRemaining', () => {
  it('returns max(0, cap - holds) for capped competitions', () => {
    expect(computeRemaining({ cap: 25, unit: 'participants' }, 0)).toBe(25);
    expect(computeRemaining({ cap: 25, unit: 'participants' }, 24)).toBe(1);
    expect(computeRemaining({ cap: 25, unit: 'participants' }, 25)).toBe(0);
    expect(computeRemaining({ cap: 25, unit: 'participants' }, 30)).toBe(0);
  });

  it('returns null for uncapped competitions and rejects invalid hold counts', () => {
    expect(computeRemaining({ cap: null, unit: 'teams' }, 12)).toBeNull();
    expect(() => computeRemaining({ cap: 25, unit: 'participants' }, -1)).toThrow(RangeError);
  });
});

describe('mock content service', () => {
  it('serves a validated copy of canonical content', async () => {
    const { content } = createMockServices();
    const result = await content.getPublicEventContent();
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.data).toEqual(eventContent);
    expect(result.data).not.toBe(eventContent);
  });

  it('isolates callers from each other’s mutations', async () => {
    const { content } = createMockServices();
    const first = await content.getPublicEventContent();
    if (!first.ok) throw new Error('expected content');
    for (const competition of first.data.competitions) competition.name = 'Tampered';
    const second = await content.getPublicEventContent();
    if (!second.ok) throw new Error('expected content');
    expect(second.data.competitions[0]?.name).toBe('Cloud Quest');
  });

  it('refuses to serve invalid content', async () => {
    const broken = structuredClone(eventContent);
    for (const competition of broken.competitions) competition.fee.bulc.amount = -5;
    const result = await createMockServices({
      content: { content: broken },
    }).content.getPublicEventContent();
    expect(result).toEqual({
      ok: false,
      error: { code: 'invalid_content', message: expect.any(String) },
    });
  });

  it('counts synthetic holds plus active records, ignoring rejected ones', async () => {
    const { content } = createMockServices({
      content: { holds: { ctf: { pending: 3, confirmed: 18 } } },
      registrations: [
        record({ competitionId: 'ctf', status: 'pending_verification' }),
        record({ competitionId: 'ctf', status: 'confirmed' }),
        record({ competitionId: 'ctf', status: 'rejected' }),
      ],
    });
    expect(await content.getCompetitionAvailability('ctf')).toEqual({
      ok: true,
      data: {
        competitionId: 'ctf',
        cap: 25,
        unit: 'participants',
        pending: 4,
        confirmed: 19,
        remaining: 2,
        isDemoData: true,
      },
    });
    const mun = await content.getCompetitionAvailability('mun');
    expect(mun.ok && mun.data.remaining).toBeNull();
    const all = await content.listCompetitionAvailability();
    expect(all.ok && all.data).toHaveLength(11);
  });

  it('notifies subscribers when demo state changes', () => {
    const services = createMockServices();
    const listener = vi.fn();
    const unsubscribe = services.content.subscribe(listener);
    services.demo?.applyScenario('ctf-full');
    expect(listener).toHaveBeenCalledTimes(1);
    unsubscribe();
    services.demo?.reset();
    expect(listener).toHaveBeenCalledTimes(1);
  });
});
