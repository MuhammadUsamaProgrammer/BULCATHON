import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { DEMO_REGISTRATIONS } from '@/data/demoFixtures';
import { quoteRegistration } from '@/domain/registration/fees';
import { buildRegistrationRequest, emptyDraft } from '@/domain/registration/request';
import { createMockServices, type MockServices } from '@/services/mock';
import { participant } from '@/tests/registrationFactory';
import { renderApp } from '@/tests/renderApp';

// Admin flows render several lazy routes; give them extra time under load.
const SLOW = { timeout: 30_000 };

async function signedInServices() {
  const services = createMockServices({ registrations: DEMO_REGISTRATIONS });
  await services.auth.signInDemo();
  return services;
}

async function submitCtf(services: MockServices) {
  const { content } = services.store.getState();
  const quote = quoteRegistration(content, {
    mode: 'competition',
    affiliation: 'bulc',
    competitionId: 'ctf',
    socialAddOn: false,
  });
  if (!quote.ok) throw new Error('quote');
  const request = buildRegistrationRequest(
    content,
    {
      ...emptyDraft(),
      mode: 'competition',
      affiliation: 'bulc',
      competitionId: 'ctf',
      participant: participant({
        fullName: 'Gate Tester',
        email: 'gate.tester@example.com',
        phone: '0345 6781234',
      }),
      sender: { senderName: 'Demo Holder', transactionId: 'DEMO-TXN-4242', paidAmount: '1000' },
    },
    {
      screenshot: { name: 'proof.png', size: 1000, type: 'image/png' },
      pitchDeck: null,
      productVisuals: [],
    },
    { total: quote.quote.total, configVersion: quote.quote.configVersion },
  );
  const result = await services.registration.submitRegistration(request, 'gate-key');
  if (!result.ok) throw new Error(result.error.message);
  return result.data.registrationId;
}

describe('admin demo', () => {
  it('redirects to the demo sign-in and returns after signing in', SLOW, async () => {
    const user = userEvent.setup();
    const services = createMockServices({ registrations: DEMO_REGISTRATIONS });
    renderApp('/admin/settings', services);
    expect(
      await screen.findByRole('heading', { level: 1, name: 'Organizer sign-in' }),
    ).toBeInTheDocument();
    expect(screen.getByText('Demo only — not real authentication')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Continue as demo organizer' }));
    expect(await screen.findByRole('heading', { level: 1, name: 'Settings' })).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Sign out' }));
    expect(
      await screen.findByRole('heading', { level: 1, name: 'Organizer sign-in' }),
    ).toBeInTheDocument();
  });

  it('shows a public submission, approves it once and keeps its seat', SLOW, async () => {
    const user = userEvent.setup();
    const services = await signedInServices();
    const id = await submitCtf(services);
    renderApp('/admin', services);

    const search = await screen.findByLabelText('Search ID, name, email, phone or code');
    await user.type(search, 'gate.tester');
    const table = await screen.findByRole('table', { name: /Registrations, page 1/ });
    const row = within(table).getByRole('link', { name: id }).closest('tr') as HTMLElement;
    expect(within(row).getByText('Pending verification')).toBeInTheDocument();

    await user.click(within(row).getByRole('link', { name: id }));
    expect(await screen.findByRole('heading', { level: 1, name: id })).toBeInTheDocument();
    expect(screen.getByText('DEMO-TXN-4242')).toBeInTheDocument();
    expect(screen.getByText('Transaction ID')).toBeInTheDocument();
    expect(
      screen.getByText(/screenshots never leave the registrant’s browser/),
    ).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Approve payment' }));
    const dialog = await screen.findByRole('dialog', { name: 'Approve this payment?' });
    await user.click(within(dialog).getByRole('button', { name: 'Confirm approval' }));
    expect(await screen.findByText(/Payment approved/)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Approve payment' })).not.toBeInTheDocument();
    expect(screen.getAllByText('Confirmed').length).toBeGreaterThan(0);
    expect(
      screen.getByText(/Registration confirmed → gate.tester@example.com/),
    ).toBeInTheDocument();

    const availability = await services.content.getCompetitionAvailability('ctf');
    expect(availability.ok && availability.data).toMatchObject({
      remaining: 22,
      confirmed: 2,
      pending: 1,
    });
  });

  it('requires a reason to reject and then releases the CTF seat', SLOW, async () => {
    const user = userEvent.setup();
    const services = await signedInServices();
    const id = await submitCtf(services);
    const { unmount } = renderApp(`/admin/registrations/${id}`, services);

    await user.click(await screen.findByRole('button', { name: 'Reject payment' }));
    const dialog = await screen.findByRole('dialog', { name: 'Reject this payment?' });
    await user.click(within(dialog).getByRole('button', { name: 'Confirm rejection' }));
    expect(
      await within(dialog).findByText('Enter a reason for the participant and other organizers.'),
    ).toBeInTheDocument();
    await user.type(within(dialog).getByLabelText('Reason for rejection'), 'Transaction not found');
    await user.click(within(dialog).getByRole('button', { name: 'Confirm rejection' }));
    expect(await screen.findByText(/Payment rejected/)).toBeInTheDocument();
    expect(screen.getByText('Reason: Transaction not found')).toBeInTheDocument();
    unmount();

    // Capacity stays an internal rule (F06): the seat is released in the
    // availability service, and nothing about seats is shown publicly.
    const availability = await services.content.getCompetitionAvailability('ctf');
    expect(availability.ok && availability.data).toMatchObject({ remaining: 23 });
    renderApp('/competitions/ctf', services);
    expect(
      await screen.findByRole('heading', { level: 1, name: /Capture the Flag/ }),
    ).toBeInTheDocument();
    expect(screen.queryByText(/seats? left/i)).not.toBeInTheDocument();
  });

  it('filters by status and competition and paginates', SLOW, async () => {
    const user = userEvent.setup();
    const services = await signedInServices();
    renderApp('/admin', services);
    await screen.findByRole('table', { name: /Registrations, page 1/ });
    await user.selectOptions(screen.getByLabelText('Status'), 'rejected');
    expect(await screen.findByText('1 registration found.')).toBeInTheDocument();
    await user.selectOptions(screen.getByLabelText('Status'), 'all');
    await user.selectOptions(screen.getByLabelText('Competition'), 'ctf');
    expect(await screen.findByText('2 registrations found.')).toBeInTheDocument();
    await user.type(screen.getByLabelText('Search ID, name, email, phone or code'), 'nobody-here');
    expect(await screen.findByText('No registrations match')).toBeInTheDocument();
  });

  it('downloads a per-competition CSV', SLOW, async () => {
    const user = userEvent.setup();
    const services = await signedInServices();
    const click = vi
      .spyOn(HTMLAnchorElement.prototype, 'click')
      .mockImplementation(() => undefined);
    renderApp('/admin', services);
    await user.click(
      await screen.findByRole('button', { name: 'Export CTF registrations as CSV' }),
    );
    expect(
      await screen.findByText(/Exported 2 CTF registrations \(bulcathon-2026-ctf-/),
    ).toBeInTheDocument();
    expect(click).toHaveBeenCalledTimes(1);
  });

  it(
    'applies settings that the public site respects, and refuses caps below holds',
    SLOW,
    async () => {
      const user = userEvent.setup();
      const services = await signedInServices();
      const { unmount } = renderApp('/admin/settings', services);

      const cap = await screen.findByLabelText('Seat cap for Capture the Flag');
      await user.clear(cap);
      await user.type(cap, '1');
      await user.click(screen.getByRole('button', { name: 'Save settings' }));
      expect(
        await screen.findByText('2 entries already hold seats; the cap cannot be lower.'),
      ).toBeInTheDocument();

      await user.clear(cap);
      await user.type(cap, '25');
      await user.click(
        screen.getByRole('checkbox', { name: 'Registration open for Capture the Flag' }),
      );
      await user.click(screen.getByRole('button', { name: 'Save settings' }));
      expect(await screen.findByText(/Settings saved/)).toBeInTheDocument();
      unmount();

      const detail = renderApp('/competitions/ctf', services);
      expect(
        await screen.findAllByText('Registration for this competition is closed.'),
      ).toHaveLength(2);
      detail.unmount();

      // Global switch off closes the wizard.
      const settings = renderApp('/admin/settings', services);
      await user.click(await screen.findByRole('checkbox', { name: /Accept registrations/ }));
      await user.click(screen.getByRole('button', { name: 'Save settings' }));
      await screen.findByText(/Settings saved/);
      settings.unmount();
      renderApp('/register', services);
      expect(await screen.findByText('Registration is closed')).toBeInTheDocument();
    },
  );

  it('closes registration once the deadline set in settings has passed', SLOW, async () => {
    const user = userEvent.setup();
    const services = await signedInServices();
    const { unmount } = renderApp('/admin/settings', services);
    const deadline = await screen.findByLabelText('Registration deadline (Pakistan time, PKT)');
    await user.type(deadline, '2020-01-01T10:00');
    await user.click(screen.getByRole('button', { name: 'Save settings' }));
    expect(await screen.findByText(/Settings saved/)).toBeInTheDocument();
    expect(services.store.getState().content.registration.deadline).toBe(
      '2020-01-01T10:00:00+05:00',
    );
    unmount();
    renderApp('/register', services);
    expect(await screen.findByText(/The registration deadline has passed/)).toBeInTheDocument();
  });

  it('shows a not-found state for unknown registration IDs', SLOW, async () => {
    const services = await signedInServices();
    renderApp('/admin/registrations/DEMO-BULC-NOPE', services);
    expect(
      await screen.findByRole('heading', { level: 1, name: 'Registration not found' }),
    ).toBeInTheDocument();
  });
});

describe('admin discount codes', () => {
  it('creates a code with a plain-language preview', SLOW, async () => {
    const user = userEvent.setup();
    const services = await signedInServices();
    renderApp('/admin/coupons', services);
    expect(
      await screen.findByRole('heading', { level: 1, name: 'Discount codes' }),
    ).toBeInTheDocument();
    expect(screen.getByText('No discount codes yet')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'New code' }));
    expect(screen.getByRole('heading', { level: 2, name: 'New discount code' })).toHaveFocus();
    await user.click(screen.getByRole('button', { name: 'Create code' }));
    expect(await screen.findByText('Some coupon details need attention.')).toBeInTheDocument();
    expect(screen.getByLabelText('Code')).toHaveFocus();

    await user.type(screen.getByLabelText('Code'), 'volunteer-10');
    await user.click(screen.getByRole('radio', { name: 'Percentage' }));
    await user.type(screen.getByLabelText('Percentage off'), '10');
    await user.selectOptions(screen.getByLabelText('Discounts'), 'competition');
    await user.click(screen.getByRole('radio', { name: 'Selected formats only' }));
    await user.click(screen.getByRole('checkbox', { name: 'CTF' }));
    await user.click(screen.getByRole('checkbox', { name: 'Other universities' }));
    await user.type(screen.getByLabelText(/Usage limit/), '5');
    expect(
      screen.getByText('10% off the competition fee for BULC students on CTF; up to 5 uses.'),
    ).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Create code' }));

    expect(await screen.findByText('Created VOLUNTEER-10.')).toBeInTheDocument();
    const table = screen.getByRole('table', { name: 'Discount codes' });
    const row = within(table)
      .getByRole('rowheader', { name: /VOLUNTEER-10/ })
      .closest('tr');
    expect(within(row as HTMLElement).getByText('Active')).toBeInTheDocument();
    expect(within(row as HTMLElement).getByText('0 of 5')).toBeInTheDocument();
    expect(services.store.getState().coupons[0]).toMatchObject({
      code: 'VOLUNTEER-10',
      formats: ['ctf'],
      tiers: ['bulc'],
      components: 'competition',
    });
  });

  it('confirms before disabling, and archives instead of deleting', SLOW, async () => {
    const user = userEvent.setup();
    const services = await signedInServices();
    services.demo?.applyScenario('demo-coupons');
    renderApp('/admin/coupons', services);

    await user.click(await screen.findByRole('button', { name: 'Disable DEMO-10OFF' }));
    let dialog = await screen.findByRole('dialog', { name: 'Disable DEMO-10OFF?' });
    expect(dialog).toHaveAccessibleDescription(/already used it keep their discount/);
    await user.click(within(dialog).getByRole('button', { name: 'Cancel' }));
    expect(services.store.getState().coupons.find((c) => c.code === 'DEMO-10OFF')?.enabled).toBe(
      true,
    );

    await user.click(screen.getByRole('button', { name: 'Disable DEMO-10OFF' }));
    dialog = await screen.findByRole('dialog', { name: 'Disable DEMO-10OFF?' });
    await user.click(within(dialog).getByRole('button', { name: 'Disable code' }));
    expect(await screen.findByText('DEMO-10OFF is disabled.')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Enable DEMO-10OFF' })).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Archive DEMO-10OFF' }));
    dialog = await screen.findByRole('dialog', { name: 'Archive DEMO-10OFF?' });
    await user.click(within(dialog).getByRole('button', { name: 'Archive code' }));
    expect(await screen.findByText('DEMO-10OFF is archived.')).toBeInTheDocument();
    expect(screen.queryByRole('rowheader', { name: /DEMO-10OFF/ })).not.toBeInTheDocument();
    await user.selectOptions(screen.getByLabelText('Status'), 'archived');
    expect(await screen.findByRole('rowheader', { name: /DEMO-10OFF/ })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Edit DEMO-10OFF' })).not.toBeInTheDocument();
    expect(services.store.getState().coupons).toHaveLength(6);
  });

  it('shows the audit history when editing', SLOW, async () => {
    const user = userEvent.setup();
    const services = await signedInServices();
    services.demo?.applyScenario('demo-coupons');
    renderApp('/admin/coupons', services);
    await user.click(await screen.findByRole('button', { name: 'Edit DEMO-FIXED100' }));
    expect(screen.getByLabelText('Code')).toBeDisabled();
    expect(screen.getByText(/Created by Demo organizer/)).toBeInTheDocument();
    const value = screen.getByLabelText('Amount off (Rs)');
    await user.clear(value);
    await user.type(value, '150');
    await user.click(screen.getByRole('button', { name: 'Save changes' }));
    expect(await screen.findByText(/Saved DEMO-FIXED100/)).toBeInTheDocument();
    expect(services.store.getState().coupons.find((c) => c.code === 'DEMO-FIXED100')).toMatchObject(
      { value: 150, history: [{ action: 'created' }, { action: 'edited' }] },
    );
  });

  it('filters registrations by DJ Night ticket', SLOW, async () => {
    const user = userEvent.setup();
    const services = await signedInServices();
    renderApp('/admin', services);
    await screen.findByRole('table', { name: /Registrations, page 1/ });
    const holders = DEMO_REGISTRATIONS.filter((r) => r.socialEntitlement !== 'none').length;
    await user.selectOptions(screen.getByLabelText('DJ Night ticket'), 'with');
    expect(await screen.findByText(`${holders} registrations found.`)).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: 'DJ Night guest list, verified only (CSV)' }),
    ).toBeInTheDocument();
  });
});

describe('read-only viewer', () => {
  async function viewerServices() {
    const services = await signedInServices();
    services.store.setState((state) => ({
      ...state,
      adminSession: { displayName: 'committee@example.com', role: 'viewer', isDemo: true },
    }));
    return services;
  }

  it('shows the dashboard without management controls or exports', SLOW, async () => {
    renderApp('/admin', await viewerServices());
    expect(await screen.findByRole('heading', { level: 1, name: 'Dashboard' })).toBeInTheDocument();
    expect(screen.getAllByText('Read-only access').length).toBeGreaterThanOrEqual(1);
    const nav = screen.getByRole('navigation', { name: 'Admin' });
    expect(within(nav).getByRole('link', { name: 'Dashboard' })).toBeInTheDocument();
    expect(within(nav).queryByRole('link', { name: 'Discount codes' })).not.toBeInTheDocument();
    expect(within(nav).queryByRole('link', { name: 'Settings' })).not.toBeInTheDocument();
    expect(await screen.findByText('DJ Night guest list')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /CSV/ })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Check connections' })).not.toBeInTheDocument();
  });

  it('redirects restricted screens back to the dashboard', SLOW, async () => {
    const services = await viewerServices();
    for (const path of ['/admin/settings', '/admin/coupons']) {
      const { unmount } = renderApp(path, services);
      expect(
        await screen.findByRole('heading', { level: 1, name: 'Dashboard' }),
      ).toBeInTheDocument();
      unmount();
    }
  });

  it('shows a registration without payment decisions or the screenshot', SLOW, async () => {
    const pending = DEMO_REGISTRATIONS.find((r) => r.status === 'pending_verification');
    if (!pending) throw new Error('fixture');
    renderApp(`/admin/registrations/${pending.id}`, await viewerServices());
    expect(await screen.findByText('Payment screenshot: super admin only.')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Approve payment' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Reject payment' })).not.toBeInTheDocument();
  });

  it('keeps full controls for the organizer', SLOW, async () => {
    renderApp('/admin', await signedInServices());
    expect(await screen.findByRole('heading', { level: 1, name: 'Dashboard' })).toBeInTheDocument();
    expect(screen.queryByText('Read-only access')).not.toBeInTheDocument();
    expect(await screen.findByRole('button', { name: 'Export all (CSV)' })).toBeInTheDocument();
    const nav = screen.getByRole('navigation', { name: 'Admin' });
    expect(within(nav).getByRole('link', { name: 'Settings' })).toBeInTheDocument();
  });
});
