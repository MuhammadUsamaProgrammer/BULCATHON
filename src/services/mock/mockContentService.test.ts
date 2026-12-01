import { describe, expect, it } from 'vitest';
import { eventContent } from '@/data/eventContent';
import { computeRemaining } from '@/domain/capacity';
import { createMockContentService } from './mockContentService';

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
    const service = createMockContentService();
    const result = await service.getPublicEventContent();
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.data).toEqual(eventContent);
    expect(result.data).not.toBe(eventContent);
  });

  it('isolates callers from each other’s mutations', async () => {
    const service = createMockContentService();
    const first = await service.getPublicEventContent();
    if (!first.ok) throw new Error('expected content');
    for (const competition of first.data.competitions) competition.name = 'Tampered';
    const second = await service.getPublicEventContent();
    if (!second.ok) throw new Error('expected content');
    expect(second.data.competitions[0]?.name).toBe('Cloud Quest');
  });

  it('refuses to serve invalid content', async () => {
    const broken = structuredClone(eventContent);
    for (const competition of broken.competitions) competition.fee.bulc.amount = -5;
    const result = await createMockContentService({ content: broken }).getPublicEventContent();
    expect(result).toEqual({
      ok: false,
      error: { code: 'invalid_content', message: expect.any(String) },
    });
  });

  it('derives CTF availability from synthetic holds and marks it as demo data', async () => {
    const service = createMockContentService({ holds: { ctf: { pending: 3, confirmed: 21 } } });
    const ctf = await service.getCompetitionAvailability('ctf');
    expect(ctf).toEqual({
      ok: true,
      data: {
        competitionId: 'ctf',
        cap: 25,
        unit: 'participants',
        pending: 3,
        confirmed: 21,
        remaining: 1,
        isDemoData: true,
      },
    });
    const mun = await service.getCompetitionAvailability('mun');
    expect(mun.ok && mun.data.remaining).toBeNull();
  });

  it('lists availability for all 11 competitions', async () => {
    const result = await createMockContentService().listCompetitionAvailability();
    expect(result.ok && result.data).toHaveLength(11);
  });
});
