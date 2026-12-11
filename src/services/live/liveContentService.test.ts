import { afterEach, describe, expect, it, vi } from 'vitest';
import { getGlobalRegistrationStatus } from '@/domain/registrationStatus';
import { createLiveContentService } from './liveContentService';

function serve(body: unknown, status = 200) {
  vi.stubGlobal(
    'fetch',
    vi.fn(async () => new Response(JSON.stringify(body), { status })),
  );
}

const settings = { globalOpen: true, deadline: null, competitions: {} };

describe('live content', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('shows registration as closed, never as a demo, until submissions are switched on', async () => {
    serve({ ok: true, data: { liveEnabled: false, settings, soldOut: [] } });
    const result = await createLiveContentService().getPublicEventContent();
    if (!result.ok) throw new Error('content failed');
    expect(result.data.registration.liveRegistrationEnabled).toBe(true);
    expect(getGlobalRegistrationStatus(result.data).open).toBe(false);
  });

  it('opens only when the server reports liveEnabled exactly true', async () => {
    serve({ ok: true, data: { liveEnabled: true, settings, soldOut: [] } });
    const result = await createLiveContentService().getPublicEventContent();
    expect(result.ok && getGlobalRegistrationStatus(result.data).open).toBe(true);
  });

  it('keeps pages working but registration closed when the server is unreachable', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => Promise.reject(new Error('offline'))),
    );
    const result = await createLiveContentService().getPublicEventContent();
    expect(result.ok && getGlobalRegistrationStatus(result.data).open).toBe(false);
  });

  it('marks a full competition as closed without publishing seat counts', async () => {
    serve({ ok: true, data: { liveEnabled: true, settings, soldOut: ['ctf'] } });
    const availability = await createLiveContentService().getCompetitionAvailability('ctf');
    expect(availability.ok && availability.data).toMatchObject({
      remaining: 0,
      cap: null,
      pending: 0,
    });
  });
});
