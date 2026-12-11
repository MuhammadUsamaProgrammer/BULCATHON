import { beforeEach, describe, expect, it } from 'vitest';
import { DEMO_REGISTRATIONS } from '@/data/demoFixtures';
import { DEFAULT_QUERY } from '@/domain/admin/registrations';
import { quoteRegistration } from '@/domain/registration/fees';
import { buildRegistrationRequest, emptyDraft } from '@/domain/registration/request';
import { participant } from '@/tests/registrationFactory';
import { createMockServices, type MockServices } from './index';

const screenshot = { name: 'proof.png', size: 1000, type: 'image/png' };

async function submitCtf(
  services: MockServices,
  email = 'ctf.tester@example.com',
  phone = '0312 3456789',
) {
  const { content } = services.store.getState();
  const draft = {
    ...emptyDraft(),
    mode: 'competition' as const,
    affiliation: 'bulc' as const,
    competitionId: 'ctf' as const,
    participant: participant({ email, phone }),
    sender: { accountHolder: 'Demo Holder', provider: 'Demo Bank', accountLast4: '7777' },
  };
  const quote = quoteRegistration(content, {
    mode: 'competition',
    affiliation: 'bulc',
    competitionId: 'ctf',
    socialAddOn: false,
  });
  if (!quote.ok) throw new Error('quote failed');
  const request = buildRegistrationRequest(
    content,
    draft,
    { screenshot, pitchDeck: null, productVisuals: [] },
    {
      total: quote.quote.total,
      configVersion: quote.quote.configVersion,
    },
  );
  const result = await services.registration.submitRegistration(request, crypto.randomUUID());
  if (!result.ok) throw new Error(result.error.message);
  return result.data.registrationId;
}

async function ctfRemaining(services: MockServices) {
  const result = await services.content.getCompetitionAvailability('ctf');
  return result.ok ? result.data.remaining : undefined;
}

let services: MockServices;
beforeEach(async () => {
  services = createMockServices({ registrations: DEMO_REGISTRATIONS });
  await services.auth.signInDemo();
});

describe('mock admin service', () => {
  it('refuses every operation without an organizer session', async () => {
    await services.auth.signOut();
    expect(services.auth.getSession()).toBeNull();
    for (const result of [
      await services.admin.getDashboardSummary(),
      await services.admin.listRegistrations(DEFAULT_QUERY),
      await services.admin.verifyPayment('DEMO-BULC-H3VN6ZJE', { decision: 'approve' }),
      await services.admin.exportRegistrations('all'),
    ]) {
      expect(result).toMatchObject({ ok: false, error: { code: 'unauthorized' } });
    }
  });

  it('shows a public submission in the admin list and dashboard', async () => {
    const id = await submitCtf(services);
    const list = await services.admin.listRegistrations({ ...DEFAULT_QUERY, search: id });
    expect(list.ok && list.data.items.map((r) => [r.id, r.status])).toEqual([
      [id, 'pending_verification'],
    ]);
    const summary = await services.admin.getDashboardSummary();
    if (!summary.ok) throw new Error('no summary');
    expect(summary.data.counts).toEqual({
      total: 7,
      pending_verification: 4,
      confirmed: 2,
      rejected: 1,
    });
    expect(summary.data.capped).toEqual([
      expect.objectContaining({ competitionId: 'ctf', remaining: 22 }),
    ]);
  });

  it('approves once: pending → confirmed, seat retained, one confirmation email', async () => {
    const id = await submitCtf(services);
    expect(await ctfRemaining(services)).toBe(22);
    const approved = await services.admin.verifyPayment(id, { decision: 'approve' });
    expect(approved.ok && approved.data.status).toBe('confirmed');
    expect(await ctfRemaining(services)).toBe(22);

    const again = await services.admin.verifyPayment(id, { decision: 'approve' });
    expect(again).toMatchObject({ ok: false, error: { code: 'conflict' } });
    const reject = await services.admin.verifyPayment(id, {
      decision: 'reject',
      reason: 'Changed mind',
    });
    expect(reject).toMatchObject({ ok: false, error: { code: 'conflict' } });

    const detail = await services.admin.getRegistration(id);
    if (!detail.ok) throw new Error('missing');
    expect(detail.data.record.history.map((h) => h.status)).toEqual([
      'pending_verification',
      'confirmed',
    ]);
    expect(detail.data.emailEvents.map((e) => e.type)).toEqual([
      'registration_received',
      'registration_confirmed',
    ]);
  });

  it('rejects with a required reason, releasing the CTF seat and clash lock', async () => {
    const id = await submitCtf(services, 'release.me@example.com', '0333 1212121');
    expect(await ctfRemaining(services)).toBe(22);

    const noReason = await services.admin.verifyPayment(id, { decision: 'reject', reason: '  ' });
    expect(noReason).toMatchObject({
      ok: false,
      error: { code: 'validation', fieldErrors: { reason: expect.any(String) } },
    });

    const rejected = await services.admin.verifyPayment(id, {
      decision: 'reject',
      reason: 'Transaction not found',
    });
    expect(rejected.ok && rejected.data.history.at(-1)).toMatchObject({
      status: 'rejected',
      note: 'Transaction not found',
    });
    expect(await ctfRemaining(services)).toBe(23);

    // The released identity can register again.
    await expect(submitCtf(services, 'release.me@example.com', '0333 1212121')).resolves.toMatch(
      /^DEMO-BULC-/,
    );
  });

  it('exports per-competition CSV without screenshots', async () => {
    const ctf = await services.admin.exportRegistrations('ctf');
    if (!ctf.ok) throw new Error('export failed');
    expect(ctf.data.rowCount).toBe(2);
    expect(ctf.data.fileName).toMatch(/^bulcathon-2026-ctf-\d{4}-\d{2}-\d{2}-\d{2}-\d{2}\.csv$/);
    const lines = ctf.data.csv.trim().split('\r\n');
    expect(lines).toHaveLength(3);
    expect(ctf.data.csv).not.toMatch(/demo-payment\.png|screenshot/i);

    const pubg = await services.admin.exportRegistrations('pubg-mobile');
    expect(pubg.ok && pubg.data.csv).toContain('DemoPlayer5; DemoPlayer6; (none)');
    const social = await services.admin.exportRegistrations('social');
    expect(social.ok && social.data.rowCount).toBe(1);
  });

  it('applies settings that public registration respects', async () => {
    const current = await services.admin.getRegistrationSettings();
    if (!current.ok) throw new Error('no settings');
    const update = structuredClone(current.data);
    update.competitions.ctf = { registrationOpen: false, cap: 25 };
    const saved = await services.admin.updateRegistrationSettings(update);
    expect(saved.ok).toBe(true);
    await expect(submitCtf(services)).rejects.toThrow(
      'Registration for this competition is closed.',
    );

    update.competitions.ctf = { registrationOpen: true, cap: 25 };
    update.deadline = '2020-01-01T00:00:00+05:00';
    await services.admin.updateRegistrationSettings(update);
    await expect(submitCtf(services)).rejects.toThrow('The registration deadline has passed.');
  });

  it('refuses a cap below existing holds and accepts a valid one', async () => {
    const current = await services.admin.getRegistrationSettings();
    if (!current.ok) throw new Error('no settings');
    const update = structuredClone(current.data);
    update.competitions.ctf = { registrationOpen: true, cap: 1 };
    expect(await services.admin.updateRegistrationSettings(update)).toMatchObject({
      ok: false,
      error: {
        code: 'validation',
        fieldErrors: { 'cap.ctf': expect.stringContaining('2 entries') },
      },
    });
    update.competitions.ctf = { registrationOpen: true, cap: 3 };
    expect((await services.admin.updateRegistrationSettings(update)).ok).toBe(true);
    expect(await ctfRemaining(services)).toBe(1);
  });

  it('keeps the organizer signed in when demo data is reset', () => {
    services.demo?.reset();
    expect(services.auth.getSession()).toMatchObject({ isDemo: true });
  });
});
