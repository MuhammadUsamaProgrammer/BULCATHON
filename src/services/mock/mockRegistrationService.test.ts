import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { DEMO_COUPONS } from '@/data/demoCoupons';
import { DEMO_CLASH_IDENTITY, DEMO_REGISTRATIONS } from '@/data/demoFixtures';
import { quoteRegistration } from '@/domain/registration/fees';
import { normalizeEmail, normalizePhone } from '@/domain/registration/identity';
import {
  buildRegistrationRequest,
  emptyDraft,
  type RegistrationDraft,
} from '@/domain/registration/request';
import type { RegistrationRequest } from '@/domain/registration/types';
import { member, participant, team } from '@/tests/registrationFactory';
import { createMockServices, type MockServices } from './index';

const screenshot = { name: 'proof.png', size: 120_000, type: 'image/png' };

function draft(overrides: Partial<RegistrationDraft> = {}): RegistrationDraft {
  return {
    ...emptyDraft(),
    mode: 'competition',
    affiliation: 'bulc',
    competitionId: 'ctf',
    participant: participant(),
    sender: { senderName: 'Demo Holder', transactionId: 'DEMO-TXN-4242', paidAmount: '1000' },
    ...overrides,
  };
}

function request(services: MockServices, d: RegistrationDraft): RegistrationRequest {
  const { content } = services.store.getState();
  const quote = quoteRegistration(content, {
    mode: d.mode ?? 'competition',
    affiliation: d.affiliation ?? 'bulc',
    competitionId: d.competitionId,
    socialAddOn: d.socialAddOn,
  });
  if (!quote.ok) throw new Error(quote.message);
  return buildRegistrationRequest(
    content,
    d,
    { screenshot, pitchDeck: null, productVisuals: [] },
    { total: quote.quote.total, configVersion: quote.quote.configVersion },
  );
}

let fetchSpy: ReturnType<typeof vi.fn>;
beforeEach(() => {
  fetchSpy = vi.fn();
  vi.stubGlobal('fetch', fetchSpy);
});
afterEach(() => {
  vi.unstubAllGlobals();
  // No Phase 1 operation may touch the network.
  expect(fetchSpy).not.toHaveBeenCalled();
});

async function ctfRemaining(services: MockServices) {
  const result = await services.content.getCompetitionAvailability('ctf');
  if (!result.ok) throw new Error('no availability');
  return result.data.remaining;
}

describe('mock registration service', () => {
  it('creates exactly one Pending verification record, a CTF hold and a simulated email', async () => {
    const services = createMockServices();
    expect(await ctfRemaining(services)).toBe(25);

    const result = await services.registration.submitRegistration(
      request(services, draft()),
      'key-1',
    );
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.data).toMatchObject({
      status: 'pending_verification',
      amount: 300,
      itemLabel: 'Capture the Flag',
      emailDelivery: 'simulated',
      isDemo: true,
    });
    expect(result.data.registrationId).toMatch(/^DEMO-BULC-[A-Z2-9]{8}$/);

    const state = services.store.getState();
    expect(state.registrations).toHaveLength(1);
    expect(state.registrations[0]?.status).toBe('pending_verification');
    expect(state.emailEvents).toEqual([
      expect.objectContaining({ type: 'registration_received', delivery: 'simulated' }),
    ]);
    expect(await ctfRemaining(services)).toBe(24);
  });

  it('returns the original result for an idempotent retry and rejects key reuse with new data', async () => {
    const services = createMockServices();
    const req = request(services, draft());
    const first = await services.registration.submitRegistration(req, 'key-1');
    const retry = await services.registration.submitRegistration(req, 'key-1');
    expect(first.ok && retry.ok && retry.data.registrationId).toBe(
      first.ok && first.data.registrationId,
    );
    expect(services.store.getState().registrations).toHaveLength(1);

    const changed = {
      ...req,
      payment: {
        ...req.payment,
        sender: { ...req.payment.sender, transactionId: 'DEMO-TXN-9999' },
      },
    };
    expect(await services.registration.submitRegistration(changed, 'key-1')).toMatchObject({
      ok: false,
      error: { code: 'conflict' },
    });
  });

  it('enforces the CTF cap: 24/25 allows one more, then sold out', async () => {
    const services = createMockServices();
    services.demo?.applyScenario('ctf-last-seat');
    expect(await ctfRemaining(services)).toBe(1);

    const last = await services.registration.submitRegistration(request(services, draft()), 'a');
    expect(last.ok).toBe(true);
    expect(await ctfRemaining(services)).toBe(0);

    const late = await services.registration.submitRegistration(
      request(
        services,
        draft({ participant: participant({ email: 'late@example.com', phone: '0311 2223334' }) }),
      ),
      'b',
    );
    expect(late).toMatchObject({ ok: false, error: { code: 'sold_out' } });
  });

  it('rejects clashing and duplicate entries by email or phone', async () => {
    const services = createMockServices();
    services.demo?.applyScenario('clash');
    const clash = await services.registration.submitRegistration(
      request(
        services,
        draft({
          competitionId: 'vibe-coding',
          participant: participant({
            email: 'someone@example.com',
            phone: DEMO_CLASH_IDENTITY.phone,
          }),
        }),
      ),
      'k',
    );
    expect(clash).toMatchObject({ ok: false, error: { code: 'duplicate' } });
    expect(clash.ok ? [] : clash.error.details).toEqual([
      'You are already registered for Cloud Quest, which runs at the same time.',
    ]);
  });

  it('rejects a team whose member is registered elsewhere', async () => {
    const services = createMockServices({ registrations: DEMO_REGISTRATIONS });
    const squad = team(3, {
      members: [member(2), member(3, { phone: '+92 300 0000003' }), member(4)],
    });
    const result = await services.registration.submitRegistration(
      request(
        services,
        draft({
          competitionId: 'pubg-mobile',
          participant: participant({ email: 'cap@example.com', phone: '0333 1234567' }),
          team: squad,
        }),
      ),
      'k',
    );
    expect(result).toMatchObject({ ok: false, error: { code: 'duplicate' } });
    expect(result.ok ? '' : result.error.details?.[0]).toContain('Member 3');
  });

  it('requires re-acknowledgement when the fee changes mid-registration', async () => {
    const services = createMockServices();
    const req = request(services, draft({ socialAddOn: true }));
    services.demo?.applyScenario('fee-change');
    expect(await services.registration.submitRegistration(req, 'k')).toMatchObject({
      ok: false,
      error: { code: 'quote_changed' },
    });
    expect(services.store.getState().registrations).toHaveLength(0);
  });

  it.each([
    ['competition-closed', 'chess', 'closed'],
    ['registration-closed', 'ctf', 'closed'],
    ['deadline-passed', 'ctf', 'closed'],
  ] as const)('blocks submissions in the %s scenario', async (scenario, competitionId, code) => {
    const services = createMockServices();
    const req = request(services, draft({ competitionId }));
    services.demo?.applyScenario(scenario);
    expect(await services.registration.submitRegistration(req, 'k')).toMatchObject({
      ok: false,
      error: { code },
    });
  });

  it('fails once in the submission-failure scenario, then succeeds on retry without duplicates', async () => {
    const services = createMockServices();
    services.demo?.applyScenario('submission-failure');
    const req = request(services, draft());
    expect(await services.registration.submitRegistration(req, 'k')).toMatchObject({
      ok: false,
      error: { code: 'unavailable' },
    });
    expect(services.store.getState().registrations).toHaveLength(0);
    const retry = await services.registration.submitRegistration(req, 'k');
    expect(retry.ok).toBe(true);
    expect(services.store.getState().registrations).toHaveLength(1);
  });

  it('blocks paid submissions missing sender details or a screenshot', async () => {
    const services = createMockServices();
    const req = request(
      services,
      draft({ sender: { senderName: 'Demo Holder', transactionId: '', paidAmount: '1000' } }),
    );
    const noScreenshot = {
      ...req,
      payment: { sender: req.payment.sender, screenshot: null },
    } as unknown as RegistrationRequest;
    const missingId = await services.registration.submitRegistration(req, 'a');
    expect(missingId).toMatchObject({ ok: false, error: { code: 'validation' } });
    expect(missingId.ok ? {} : missingId.error.fieldErrors).toHaveProperty([
      'payment.sender.transactionId',
    ]);
    const missingShot = await services.registration.submitRegistration(noScreenshot, 'b');
    expect(missingShot.ok ? {} : missingShot.error.fieldErrors).toHaveProperty([
      'payment.screenshot',
    ]);
  });

  it('rejects hidden incompatible fields', async () => {
    const services = createMockServices();
    const req = request(services, draft());
    const tampered: RegistrationRequest = {
      ...req,
      participant: { ...req.participant, cnic: '0000012345671' },
    };
    expect(await services.registration.submitRegistration(tampered, 'k')).toMatchObject({
      ok: false,
      error: {
        code: 'validation',
        details: ['A CNIC is asked only from students of other universities.'],
      },
    });
  });

  it('keeps social-only tickets out of the CTF hold and clash group, and prevents duplicates', async () => {
    const services = createMockServices();
    const social = request(services, draft({ mode: 'social_only', competitionId: 'ctf' }));
    expect(social.competitionId).toBeNull();
    const first = await services.registration.submitRegistration(social, 'a');
    expect(first.ok && [first.data.amount, first.data.itemLabel]).toEqual([
      500,
      'DJ Night ticket only',
    ]);
    expect(await ctfRemaining(services)).toBe(25);

    // The same person can still enter a competition (social is not a parallel competition).
    expect(
      (await services.registration.submitRegistration(request(services, draft()), 'b')).ok,
    ).toBe(true);
    // But not buy a second standalone ticket.
    expect(await services.registration.submitRegistration(social, 'c')).toMatchObject({
      ok: false,
      error: { code: 'duplicate' },
    });
  });

  it('records teammates under the team leader’s university and fee tier', async () => {
    const services = createMockServices();
    const { content } = services.store.getState();
    const d = draft({
      competitionId: 'launchpad-live',
      team: team(1, {
        members: [
          member(2, {
            affiliation: 'outsider',
            university: 'Other University',
            cnic: '00000-1234567-2',
          }),
        ],
      }),
    });
    const req = buildRegistrationRequest(
      content,
      d,
      { screenshot, pitchDeck: null, productVisuals: [] },
      { total: 1000, configVersion: content.registration.configVersion },
    );
    const result = await services.registration.submitRegistration(req, 'k');
    expect(result.ok).toBe(true);
    const saved = services.store.getState().registrations.at(-1);
    expect(saved?.quote.total).toBe(1000);
    expect(saved?.team?.members[0]).toMatchObject({
      affiliation: 'bulc',
      university: saved?.participant.university,
      cnic: '',
    });
  });

  it('reports conflicts early for the wizard', async () => {
    const services = createMockServices();
    services.demo?.applyScenario('clash');
    const result = await services.registration.checkConflicts({
      mode: 'competition',
      competitionId: 'mun',
      participant: { email: DEMO_CLASH_IDENTITY.email, phone: '' },
      team: null,
      socialAddOn: false,
    });
    expect(result).toEqual({
      ok: true,
      data: ['You are already registered for Cloud Quest, which runs at the same time.'],
    });
  });

  it('resets to the initial demo state', async () => {
    const services = createMockServices();
    await services.registration.submitRegistration(request(services, draft()), 'k');
    services.demo?.applyScenario('registration-closed');
    services.demo?.reset();
    expect(services.store.getState().registrations).toHaveLength(0);
    expect(services.store.getState().content.registration.globalOpen).toBe(true);
  });
});

describe('demo fixtures', () => {
  it('are synthetic, unique and internally consistent', () => {
    const ids = DEMO_REGISTRATIONS.map((r) => r.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const r of DEMO_REGISTRATIONS) {
      expect(r.isDemo).toBe(true);
      expect(r.participant.fullName).toMatch(/^Demo /);
      expect(normalizeEmail(r.participant.email)).toMatch(/@example\.com$/);
      expect(normalizePhone(r.participant.phone)).not.toBeNull();
    }
  });
});

describe('discount coupons', () => {
  const coupons = DEMO_COUPONS;

  function couponRequest(services: MockServices, code: string, total: number) {
    const { content } = services.store.getState();
    return buildRegistrationRequest(
      content,
      draft({ couponCode: code }),
      { screenshot, pitchDeck: null, productVisuals: [] },
      { total, configVersion: content.registration.configVersion },
    );
  }

  const ctfInput = {
    mode: 'competition' as const,
    affiliation: 'bulc' as const,
    competitionId: 'ctf' as const,
    socialAddOn: false,
  };

  it('has no active codes by default', async () => {
    const services = createMockServices();
    expect(services.store.getState().coupons).toEqual([]);
    expect(
      await services.registration.previewCoupon({ ...ctfInput, couponCode: 'DEMO-FIXED100' }),
    ).toMatchObject({ ok: false, error: { code: 'coupon_invalid' } });
  });

  it('adds only DEMO- codes through the demo control', () => {
    const services = createMockServices();
    services.demo?.applyScenario('demo-coupons');
    services.demo?.applyScenario('demo-coupons');
    const codes = services.store.getState().coupons.map((coupon) => coupon.code);
    expect(codes).toHaveLength(DEMO_COUPONS.length);
    expect(codes.every((code) => code.startsWith('DEMO-'))).toBe(true);
  });

  it('previews a discounted quote without recording a use', async () => {
    const services = createMockServices({ coupons });
    const result = await services.registration.previewCoupon({
      ...ctfInput,
      couponCode: 'demo-fixed100',
    });
    expect(result).toMatchObject({
      ok: true,
      data: { total: 200, discount: { code: 'DEMO-FIXED100', discount: 100 } },
    });
    expect(
      await services.registration.previewCoupon({ ...ctfInput, couponCode: 'DEMO-EXPIRED' }),
    ).toMatchObject({ ok: false, error: { code: 'coupon_invalid', message: /expired/ } });
    expect(services.store.getState().registrations).toHaveLength(0);
  });

  it('stores the discount in the immutable fee snapshot', async () => {
    const services = createMockServices({ coupons });
    const result = await services.registration.submitRegistration(
      couponRequest(services, 'DEMO-FIXED100', 200),
      'k',
    );
    expect(result).toMatchObject({ ok: true, data: { amount: 200 } });
    const record = services.store.getState().registrations[0];
    expect(record?.quote.total).toBe(200);
    expect(record?.quote.discount).toMatchObject({ code: 'DEMO-FIXED100', subtotal: 300 });
    expect(record?.quote.lines.at(-1)).toMatchObject({ kind: 'discount', amount: -100 });

    // Changing the coupon later does not rewrite the snapshot.
    services.store.setState((state) => ({
      ...state,
      coupons: state.coupons.map((coupon) =>
        coupon.code === 'DEMO-FIXED100' ? { ...coupon, value: 50 } : coupon,
      ),
    }));
    expect(services.store.getState().registrations[0]?.quote.total).toBe(200);
  });

  it('re-validates the code at submission', async () => {
    const services = createMockServices({ coupons });
    const req = couponRequest(services, 'DEMO-FIXED100', 200);
    services.store.setState((state) => ({
      ...state,
      coupons: state.coupons.map((coupon) =>
        coupon.code === 'DEMO-FIXED100' ? { ...coupon, enabled: false } : coupon,
      ),
    }));
    expect(await services.registration.submitRegistration(req, 'k')).toMatchObject({
      ok: false,
      error: { code: 'coupon_invalid', message: /removed from your total/ },
    });
    expect(services.store.getState().registrations).toHaveLength(0);
  });

  it('rejects a total that does not match the discounted quote', async () => {
    const services = createMockServices({ coupons });
    expect(
      await services.registration.submitRegistration(
        couponRequest(services, 'DEMO-FIXED100', 300),
        'k',
      ),
    ).toMatchObject({ ok: false, error: { code: 'quote_changed' } });
  });

  it('refuses a code that would make a paid registration free (D14)', async () => {
    const services = createMockServices({ coupons });
    const result = await services.registration.submitRegistration(
      couponRequest(services, 'DEMO-FULL', 0),
      'k',
    );
    expect(result.ok).toBe(false);
    expect(JSON.stringify(result)).toMatch(/reduce your total to zero/);
    expect(services.store.getState().registrations).toHaveLength(0);
  });

  it('enforces usage limits from active registrations', async () => {
    const limited = DEMO_COUPONS.filter((coupon) => coupon.code === 'DEMO-FIXED100').map(
      (coupon) => ({ ...coupon, maxRedemptions: 1 }),
    );
    const services = createMockServices({ coupons: limited });
    const first = await services.registration.submitRegistration(
      couponRequest(services, 'DEMO-FIXED100', 200),
      'k1',
    );
    expect(first.ok).toBe(true);
    expect(
      await services.registration.previewCoupon({
        ...ctfInput,
        competitionId: 'vibe-coding',
        couponCode: 'DEMO-FIXED100',
      }),
    ).toMatchObject({ ok: false, error: { message: /usage limit/ } });

    // Rejecting the registration releases its use.
    services.store.setState((state) => ({
      ...state,
      registrations: state.registrations.map((record) => ({ ...record, status: 'rejected' })),
    }));
    expect(
      await services.registration.previewCoupon({
        ...ctfInput,
        competitionId: 'vibe-coding',
        couponCode: 'DEMO-FIXED100',
      }),
    ).toMatchObject({ ok: true });
  });
});
