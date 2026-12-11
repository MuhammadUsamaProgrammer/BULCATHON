// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { eventContent } from '@/data/eventContent';
import { ctfRequest } from './testRequests';

/** Vercel's request body limit (4.5 MB), taken in decimal bytes to be conservative. */
const VERCEL_LIMIT_BYTES = 4_500_000;

describe('submission payload size', () => {
  it('fits the largest allowed screenshot and a maximal team request under Vercel’s limit', async () => {
    const maxFile = eventContent.payment.evidence.maxFileBytes;
    expect(maxFile).toBe(4 * 1024 * 1024);

    const request = ctfRequest(eventContent);
    const long = (n: number) => 'x'.repeat(n);
    request.participant = { ...request.participant, fullName: long(120), university: long(200) };
    request.team = {
      teamName: long(80),
      captainInGameId: long(60),
      startupName: long(120),
      startupDescription: long(2000),
      prototypeLink: long(300),
      members: Array.from({ length: 10 }, () => ({
        name: long(120),
        email: `${long(60)}@example.com`,
        phone: '0300 1234567',
        university: long(200),
        affiliation: 'outsider' as const,
        inGameId: long(60),
        cnic: '3520212345671',
      })),
    };

    const form = new FormData();
    form.set('request', JSON.stringify(request));
    form.set('idempotencyKey', crypto.randomUUID());
    // Multipart sends the file as raw bytes; there is no base64 inflation.
    form.set(
      'screenshot',
      new File([new Uint8Array(maxFile)], `${long(120)}.png`, { type: 'image/png' }),
    );
    const encoded = await new Response(form).arrayBuffer();
    expect(encoded.byteLength).toBeLessThan(VERCEL_LIMIT_BYTES);
    expect(encoded.byteLength - maxFile).toBeLessThan(50_000);
  });
});
