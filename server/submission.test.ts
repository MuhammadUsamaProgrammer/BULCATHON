// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { sniffImageType } from './files';
import { HttpError } from './http';
import { liveContent } from './store';
import {
  buildRecord,
  evaluateSubmission,
  identityKeys,
  newRegistrationId,
  transactionKey,
} from './submission';
import { ctfRequest, launchpadRequest, PNG_BYTES } from './testRequests';

const content = liveContent({ liveEnabled: true, settings: null });
const base = {
  content,
  related: [],
  activeHolds: 0,
  transactionUsed: false,
  now: new Date('2026-12-13T10:00:00Z'),
};

function errorOf(run: () => unknown) {
  try {
    run();
  } catch (error) {
    if (error instanceof HttpError) return error.body;
    throw error;
  }
  return null;
}

describe('live submission checks', () => {
  it('accepts a valid paid entry and prices it on the server', () => {
    const request = ctfRequest(content);
    expect(evaluateSubmission(request, base).total).toBe(request.acknowledgedQuote.total);
  });

  it('refuses everything while live registration is switched off', () => {
    const off = liveContent({ liveEnabled: false, settings: null });
    expect(
      errorOf(() => evaluateSubmission(ctfRequest(off), { ...base, content: off })),
    ).toMatchObject({
      code: 'closed',
    });
  });

  it('never trusts a total computed in the browser', () => {
    const request = ctfRequest(content);
    request.acknowledgedQuote.total = 1;
    expect(errorOf(() => evaluateSubmission(request, base))?.code).toBe('quote_changed');
  });

  it('refuses a reused transaction ID, a full competition and duplicates', () => {
    const request = ctfRequest(content);
    expect(
      errorOf(() => evaluateSubmission(request, { ...base, transactionUsed: true }))?.code,
    ).toBe('duplicate');
    expect(errorOf(() => evaluateSubmission(request, { ...base, activeHolds: 25 }))?.code).toBe(
      'sold_out',
    );
  });

  it('enforces a per-competition deadline in PKT (D13)', () => {
    const settings = {
      globalOpen: true,
      deadline: null,
      competitions: {
        ctf: { registrationOpen: true, cap: 25, deadline: '2026-12-13T12:00:00+05:00' },
      },
    };
    const closed = liveContent({ liveEnabled: true, settings });
    expect(
      errorOf(() => evaluateSubmission(ctfRequest(closed), { ...base, content: closed }))?.code,
    ).toBe('closed');
  });

  it.each([
    ['bulc', 1000],
    ['outsider', 2500],
  ] as const)(
    'accepts Launchpad Live teams of 1–4 led by a %s student at Rs %i, without a pitch deck',
    (affiliation, fee) => {
      for (const size of [1, 2, 3, 4]) {
        const request = launchpadRequest(content, { affiliation, members: size - 1 });
        const quote = evaluateSubmission(request, base);
        expect(quote.total).toBe(fee);
        expect(quote.requiresPolicyApproval).toBe(false);
        expect(buildRecord('BULC-AAAAAAAA', request, quote, 'x').pitch).toBeNull();
      }
    },
  );

  it('keeps the included DJ Night coverage question open instead of refusing (V5)', () => {
    const quote = evaluateSubmission(launchpadRequest(content, { affiliation: 'outsider' }), base);
    expect(quote.socialEntitlement).toBe('included_coverage_unresolved');
    expect(quote.notices).toHaveLength(1);
  });

  it('refuses pitch files sent with a registration', () => {
    const request = {
      ...launchpadRequest(content),
      pitch: { deck: { name: 'deck.pdf', size: 10, type: 'application/pdf' }, visuals: [] },
    };
    expect(errorOf(() => evaluateSubmission(request, base))?.details).toContain(
      'File uploads do not apply to this competition.',
    );
  });

  it('accepts an external PUBG Mobile squad at its flat squad fee', () => {
    const request = launchpadRequest(content, { affiliation: 'outsider', members: 3 });
    const team = request.team;
    if (!team) throw new Error('team expected');
    const pubg = {
      ...request,
      competitionId: 'pubg-mobile' as const,
      team: {
        ...team,
        teamName: '',
        startupName: '',
        startupDescription: '',
        captainInGameId: 'captain1',
        members: team.members.map((m, i) => ({ ...m, inGameId: `player${i}` })),
      },
    };
    expect(evaluateSubmission(pubg, base).total).toBe(2500);
  });

  it('refuses discount codes until they are server-validated', () => {
    const request = { ...ctfRequest(content), couponCode: 'ANY' };
    expect(errorOf(() => evaluateSubmission(request, base))?.code).toBe('coupon_invalid');
  });

  it('rejects synthetic-only rules being bypassed with a real CNIC only in live mode', () => {
    const request = ctfRequest(content);
    request.participant.fullName = '';
    expect(errorOf(() => evaluateSubmission(request, base))?.code).toBe('validation');
  });

  it('derives lookup keys from normalized emails, phones and transaction IDs', () => {
    expect(
      identityKeys(ctfRequest(content, { email: ' A@Example.com ', phone: '0300-1234567' })),
    ).toEqual(['e:a@example.com', 'p:+923001234567']);
    expect(transactionKey('ft 12-34/5')).toBe('t:FT12345');
    expect(newRegistrationId()).toMatch(/^BULC-[A-Z2-9]{8}$/);
  });
});

describe('screenshot signatures', () => {
  it('detects real image types and ignores the declared type', () => {
    expect(sniffImageType(PNG_BYTES)).toBe('image/png');
    expect(sniffImageType(new Uint8Array([0xff, 0xd8, 0xff, 0xe0]))).toBe('image/jpeg');
    expect(sniffImageType(new TextEncoder().encode('RIFF\0\0\0\0WEBPVP8 '))).toBe('image/webp');
    expect(sniffImageType(new TextEncoder().encode('%PDF-1.7'))).toBeNull();
    expect(sniffImageType(new TextEncoder().encode('<svg onload=alert(1)>'))).toBeNull();
  });
});
