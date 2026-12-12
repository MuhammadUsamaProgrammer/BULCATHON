import { afterEach, describe, expect, it, vi } from 'vitest';
import type { RegistrationRequest } from '@/domain/registration/types';
import type { LiveAuthService } from './liveAuthService';
import type { LiveContentService } from './liveContentService';
import { createLiveRegistrationService } from './liveRegistrationService';

const content = { refresh: vi.fn() } as unknown as LiveContentService;
const auth = { getSession: () => null, getIdToken: async () => null } as unknown as LiveAuthService;

const request = {
  competitionId: 'launchpad-live',
  pitch: { deck: { name: 'deck.pdf', size: 7, type: 'application/pdf' }, visuals: [] },
  payment: { sender: { senderName: 'Synthetic', transactionId: 'T-1' } },
} as unknown as RegistrationRequest;

describe('live registration uploads', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('sends the pitch deck in chunks first and names the upload in the submission', async () => {
    const calls: { url: string; method: string; body: unknown }[] = [];
    vi.stubGlobal(
      'fetch',
      vi.fn(async (url: string, init: RequestInit) => {
        calls.push({ url, method: init.method ?? 'GET', body: init.body });
        const data =
          url === '/api/uploads'
            ? { uploadId: '00000000-0000-4000-8000-000000000001', chunkBytes: 3 }
            : url.startsWith('/api/uploads/')
              ? { received: 3, complete: false }
              : { registrationId: 'BULC-AAAAAAAA' };
        return new Response(JSON.stringify({ ok: true, data }), { status: 200 });
      }),
    );
    const service = createLiveRegistrationService(content, auth);
    const deck = new File(['%PDF-17'], 'deck.pdf', { type: 'application/pdf' });
    const screenshot = new File(['png'], 'proof.png', { type: 'image/png' });
    const result = await service.submitRegistration(request, crypto.randomUUID(), {
      screenshot,
      pitchDeck: deck,
      productVisuals: [],
    });
    expect(result.ok).toBe(true);
    expect(calls.map((call) => `${call.method} ${call.url}`)).toEqual([
      'POST /api/uploads',
      'PUT /api/uploads/00000000-0000-4000-8000-000000000001?offset=0',
      'PUT /api/uploads/00000000-0000-4000-8000-000000000001?offset=3',
      'PUT /api/uploads/00000000-0000-4000-8000-000000000001?offset=6',
      'POST /api/registrations',
    ]);
    const sent = JSON.parse((calls[4]?.body as FormData).get('request') as string) as {
      pitch: { deck: { uploadId: string } };
    };
    expect(sent.pitch.deck.uploadId).toBe('00000000-0000-4000-8000-000000000001');

    // A retry reuses the finished upload instead of sending the file again.
    calls.length = 0;
    await service.submitRegistration(request, crypto.randomUUID(), {
      screenshot,
      pitchDeck: deck,
      productVisuals: [],
    });
    expect(calls.map((call) => call.url)).toEqual(['/api/registrations']);
  });
});
