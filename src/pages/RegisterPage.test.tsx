import { screen, waitFor, within } from '@testing-library/react';
import userEvent, { type UserEvent } from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { DEMO_CLASH_IDENTITY } from '@/data/demoFixtures';
import { createMockServices, type MockServices } from '@/services/mock';
import { renderApp } from '@/tests/renderApp';

const png = () => new File([new Uint8Array(2048)], 'payment.png', { type: 'image/png' });

async function heading(name: string | RegExp) {
  return screen.findByRole('heading', { level: 2, name });
}

async function next(user: UserEvent, name = /^Continue/) {
  await user.click(screen.getByRole('button', { name }));
}

async function chooseEntry(user: UserEvent, label: RegExp) {
  await user.click(await screen.findByRole('radio', { name: label }));
  await next(user);
  await heading('Personal details');
}

let people = 0;

/** Types a made-up participant into every empty personal-details field shown. */
async function typePersonal(user: UserEvent) {
  people += 1;
  const id = String(people).padStart(3, '0');
  const values: [RegExp, string][] = [
    [/^Full name/, `Test Participant ${id}`],
    [/^Email/, `participant${id}@example.com`],
    [/^WhatsApp number/, `0300 1234${id}`],
    [/^University/, 'Example University'],
    [/^Department or program/, 'Computer Science'],
    [/^Semester/, '5'],
    [/^Enrollment number/, `03-134-${id}`],
    [/^CNIC number/, `00000-1234${id}-1`],
  ];
  for (const [label, value] of values) {
    const field = screen.queryByLabelText<HTMLInputElement>(label);
    if (field && !field.value) await user.type(field, value);
  }
}

/** Registrants type their own details: no step offers to fill them in. */
function expectNoAutofill() {
  expect(
    screen.queryByRole('button', { name: /sample details|synthetic payment/i }),
  ).not.toBeInTheDocument();
}

async function fillPersonal(user: UserEvent) {
  expectNoAutofill();
  await typePersonal(user);
  await next(user);
}

/** Types made-up sender details on the payment step. */
async function typeSender(user: UserEvent) {
  await user.type(screen.getByLabelText(/^Sender name/), 'Test Sender');
  await user.type(
    screen.getByLabelText(/^Transaction ID/),
    `TXN-${String(people).padStart(6, '0')}`,
  );
}

async function pay(user: UserEvent) {
  await heading('Payment');
  expectNoAutofill();
  await typeSender(user);
  await user.upload(screen.getByLabelText('Payment screenshot'), png());
  await user.click(screen.getByRole('button', { name: 'Submit registration' }));
}

function setup(path: string, services: MockServices = createMockServices()) {
  const user = userEvent.setup();
  const utils = renderApp(path, services);
  return { user, services, ...utils };
}

// Full multi-step flows with typing; allow more time under parallel load.
describe('registration wizard', { timeout: 20_000 }, () => {
  it('completes a deep-linked BULC entry with the DJ Night add-on (Rs 800)', async () => {
    const { user, services } = setup('/register?competition=vibe-coding');
    expect(
      await screen.findByText('Registering for Vibe Coding Web Dev Competition'),
    ).toBeInTheDocument();

    await chooseEntry(user, /^BULC student/);
    await fillPersonal(user);

    await heading('Competition');
    expect(screen.getByRole('radio', { name: /Vibe Coding Web Dev Competition/ })).toBeChecked();
    await next(user);

    await heading('DJ Night ticket');
    await user.click(screen.getByRole('radio', { name: /Yes, add DJ Night ticket \(\+Rs 500\)/ }));
    await next(user);

    await heading('Fee summary');
    const breakdown = screen.getByRole('table', { name: 'Fee breakdown' });
    expect(within(breakdown).getByText('Rs 300')).toBeInTheDocument();
    expect(within(breakdown).getByText('Rs 500')).toBeInTheDocument();
    expect(within(breakdown).getByText('Rs 800')).toBeInTheDocument();
    await next(user, /Continue to payment/);

    await pay(user);
    await heading('You’re registered');
    expect(screen.getByText(/^DEMO-BULC-[A-Z2-9]{8}$/)).toBeInTheDocument();
    expect(screen.getByText('Pending verification')).toBeInTheDocument();
    expect(screen.getByText('Demo confirmation')).toBeInTheDocument();
    expect(screen.getByText(/does not send email/)).toBeInTheDocument();

    const { registrations, emailEvents } = services.store.getState();
    expect(registrations).toHaveLength(1);
    expect(registrations[0]).toMatchObject({
      competitionId: 'vibe-coding',
      status: 'pending_verification',
    });
    expect(registrations[0]?.quote.total).toBe(800);
    expect(emailEvents).toHaveLength(1);
  });

  it('sells an outsider a DJ Night ticket only, skipping competition and add-on steps', async () => {
    const { user, services } = setup('/register?mode=dj-night');
    expect(await screen.findByRole('radio', { name: /DJ Night ticket only/ })).toBeChecked();
    await user.click(screen.getByRole('radio', { name: /^Student from another university/ }));
    expect(screen.getByText('Rs 1,000')).toBeInTheDocument();
    await next(user);
    await heading('Personal details');
    expect(screen.queryByLabelText('Enrollment number')).not.toBeInTheDocument();
    expect(screen.queryByLabelText(/Student ID/)).not.toBeInTheDocument();
    expect(screen.queryByLabelText('Department or program')).not.toBeInTheDocument();
    expect(screen.getByLabelText(/University/)).toHaveAccessibleName(/^University\s*\(optional\)$/);
    expect(screen.getByLabelText('CNIC number')).toBeInTheDocument();
    await fillPersonal(user);

    await heading('Fee summary');
    expect(screen.getAllByText('Not needed')).toHaveLength(2);
    await next(user, /Continue to payment/);
    await pay(user);
    await heading('You’re registered');
    expect(screen.getByText('DJ Night ticket only')).toBeInTheDocument();
    const [ticket] = services.store.getState().registrations;
    expect(ticket).toMatchObject({ mode: 'social_only', competitionId: null, team: null });
    expect(ticket?.quote.total).toBe(1000);
    expect(ticket?.participant).toMatchObject({ department: '', semester: '' });
    expect(ticket?.participant.cnic).toMatch(/^00000\d{8}$/);
    expect(ticket?.payment).toMatchObject({
      sender: { senderName: expect.any(String) as string },
      transactionId: null,
    });
  });

  it('keeps the old DJ ticket link working', async () => {
    setup('/register?mode=social');
    expect(await screen.findByRole('radio', { name: /DJ Night ticket only/ })).toBeChecked();
  });

  it('asks outsiders for a CNIC and refuses a real-looking one in the demo', async () => {
    const { user } = setup('/register?competition=ctf');
    await chooseEntry(user, /^Student from another university/);
    await typePersonal(user);
    const cnic = screen.getByLabelText('CNIC number');
    expect((cnic as HTMLInputElement).value).toMatch(/^00000-/);
    await user.clear(cnic);
    await user.type(cnic, '90000-1234567-1');
    await next(user);
    await waitFor(() => expect(cnic).toHaveFocus());
    expect(cnic).toHaveAccessibleDescription(/only accepts synthetic CNICs/);
  });

  it('shows field errors and focuses the first invalid field', async () => {
    const { user } = setup('/register');
    await heading('Participant type');
    await next(user);
    expect(await screen.findByText('Choose where you study.')).toBeInTheDocument();

    await chooseEntry(user, /^Student from another university/);
    await next(user);
    const name = screen.getByLabelText('Full name');
    await waitFor(() => expect(name).toHaveFocus());
    expect(name).toHaveAttribute('aria-invalid', 'true');
    expect(name).toHaveAccessibleDescription('Full name is required.');
    expect(screen.getByLabelText('Email')).toHaveAccessibleDescription(/Email is required/);
  });

  it('ignores an invalid competition query and requires a choice', async () => {
    const { user } = setup('/register?competition=not-real');
    await chooseEntry(user, /^BULC student/);
    expect(screen.queryByText(/Registering for/)).not.toBeInTheDocument();
    await fillPersonal(user);
    await heading('Competition');
    await next(user);
    expect(await screen.findAllByText('Choose a competition.')).not.toHaveLength(0);
  });

  it('disables a sold-out CTF in the competition list', async () => {
    const services = createMockServices();
    services.demo?.applyScenario('ctf-full');
    const { user } = setup('/register', services);
    await chooseEntry(user, /^BULC student/);
    await fillPersonal(user);
    await heading('Competition');
    expect(screen.getByRole('radio', { name: /Capture the Flag/ })).toBeDisabled();
  });

  it('blocks a clashing registration before payment', async () => {
    const services = createMockServices();
    services.demo?.applyScenario('clash');
    const { user } = setup('/register?competition=mun', services);
    await chooseEntry(user, /^BULC student/);
    await typePersonal(user);
    const email = screen.getByLabelText('Email');
    await user.clear(email);
    await user.type(email, DEMO_CLASH_IDENTITY.email);
    await next(user);
    await heading('Competition');
    await next(user);
    const alert = await screen.findByRole('alert');
    expect(alert).toHaveTextContent(
      'already registered for Cloud Quest, which runs at the same time',
    );
    expect(screen.getByRole('heading', { level: 2, name: 'Competition' })).toBeInTheDocument();
  });

  it('requires payment evidence, then retries a failed submission without duplicates', async () => {
    const services = createMockServices();
    services.demo?.applyScenario('submission-failure');
    const { user } = setup('/register?competition=ctf', services);
    await chooseEntry(user, /^Student from another university/);
    await fillPersonal(user);
    await heading('Competition');
    await next(user);
    await heading('DJ Night ticket');
    expect(screen.getByText('DJ Night ticket included')).toBeInTheDocument();
    expect(screen.queryByRole('checkbox')).not.toBeInTheDocument();
    await next(user);
    await heading('Fee summary');
    await next(user, /Continue to payment/);
    await heading('Payment');

    await user.click(screen.getByRole('button', { name: 'Submit registration' }));
    expect(await screen.findByText('Sender name is required.')).toBeInTheDocument();
    expect(screen.getByText('Transaction ID is required.')).toBeInTheDocument();
    expect(screen.getByText('Payment screenshot is required.')).toBeInTheDocument();

    await typeSender(user);
    await user.upload(screen.getByLabelText('Payment screenshot'), png());
    expect(screen.getByText('payment.png')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Submit registration' }));
    expect(await screen.findByText('Submission failed')).toBeInTheDocument();
    expect(services.store.getState().registrations).toHaveLength(0);

    await user.click(screen.getByRole('button', { name: 'Retry submission' }));
    await heading('You’re registered');
    expect(services.store.getState().registrations).toHaveLength(1);
  });

  it('rejects an oversized or non-image screenshot with a clear error', async () => {
    const { user } = setup('/register?competition=chess');
    await chooseEntry(user, /^BULC student/);
    await fillPersonal(user);
    await next(user);
    await next(user);
    await next(user, /Continue to payment/);
    await heading('Payment');
    await typeSender(user);
    const big = new File([new Uint8Array(4 * 1024 * 1024 + 1)], 'big.png', { type: 'image/png' });
    await user.upload(screen.getByLabelText('Payment screenshot'), big);
    await user.click(screen.getByRole('button', { name: 'Submit registration' }));
    expect(
      await screen.findByText('Payment screenshot must be 4 MB or smaller.'),
    ).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Remove payment screenshot' }));
    expect(screen.getByRole('button', { name: 'Choose payment screenshot' })).toBeInTheDocument();
  });

  it('prevents duplicate submissions from repeated clicks', async () => {
    const services = createMockServices({ submitLatencyMs: 50 });
    const { user } = setup('/register?competition=tekken', services);
    await chooseEntry(user, /^BULC student/);
    await fillPersonal(user);
    await next(user);
    await next(user);
    await next(user, /Continue to payment/);
    await heading('Payment');
    await typeSender(user);
    await user.upload(screen.getByLabelText('Payment screenshot'), png());
    const submit = screen.getByRole('button', { name: 'Submit registration' });
    await user.click(submit);
    await user.click(submit);
    await user.dblClick(submit);
    await heading('You’re registered');
    expect(services.store.getState().registrations).toHaveLength(1);
  });

  it('requires acknowledgement when the fee changes before submission', async () => {
    const services = createMockServices();
    const { user } = setup('/register?competition=cloud-quest', services);
    await chooseEntry(user, /^BULC student/);
    await fillPersonal(user);
    await next(user);
    await user.click(screen.getByRole('radio', { name: /Yes, add DJ Night ticket/ }));
    await next(user);
    await next(user, /Continue to payment/);
    await heading('Payment');

    services.demo?.applyScenario('fee-change');
    await typeSender(user);
    await user.upload(screen.getByLabelText('Payment screenshot'), png());
    await user.click(screen.getByRole('button', { name: 'Submit registration' }));

    await heading('Fee summary');
    expect(screen.getByText(/total changed from Rs 800 to Rs 900/)).toBeInTheDocument();
    await next(user, /Continue to payment/);
    expect(
      await screen.findByText('Please accept the updated total to continue.'),
    ).toBeInTheDocument();
    await user.click(
      screen.getByRole('checkbox', { name: /I accept the updated total of Rs 900/ }),
    );
    await next(user, /Continue to payment/);
    await heading('Payment');
    expect(screen.getByText('Rs 900')).toBeInTheDocument();
  });

  it('builds a PUBG squad of four with two chosen DJ Night tickets: Rs 1,000 + Rs 1,000', async () => {
    const { user, services } = setup('/register?competition=pubg-mobile');
    await chooseEntry(user, /^BULC student/);
    await fillPersonal(user);
    await heading('Competition');
    expect(screen.getByText(/Exactly 4 members including you/)).toBeInTheDocument();

    expect(screen.queryByLabelText(/Squad name/)).not.toBeInTheDocument();
    expect(screen.getByText(/identified by your name as captain/)).toBeInTheDocument();
    expect(screen.queryByText(/seats left/i)).not.toBeInTheDocument();
    // In-game names are optional: the captain and member 4 leave them blank.
    for (const n of [2, 3, 4]) {
      await user.type(screen.getByLabelText(`Member ${n} name`), `Player ${n}`);
      await user.type(screen.getByLabelText(`Member ${n} WhatsApp number`), `0300 99999${n}${n}`);
      if (n < 4) {
        await user.type(screen.getByLabelText(new RegExp(`^Member ${n} in-game name`)), `P${n}`);
      }
    }
    await next(user);
    await heading('DJ Night ticket');
    // BULC teams choose, per person, who gets a DJ Night ticket. Nobody is selected by default.
    const group = screen.getByRole('group', {
      name: 'Select the team members who want to attend DJ Night.',
    });
    const boxes = within(group).getAllByRole('checkbox');
    expect(boxes).toHaveLength(4);
    for (const box of boxes) expect(box).not.toBeChecked();
    expect(within(group).getByText('No DJ Night tickets selected.')).toBeInTheDocument();
    await user.click(within(group).getByRole('checkbox', { name: /\(team leader\) — \+Rs 500/ }));
    await user.click(within(group).getByRole('checkbox', { name: 'Player 3 — +Rs 500' }));
    expect(within(group).getByText('2 DJ Night tickets: +Rs 1,000')).toBeInTheDocument();
    await next(user);
    await heading('Fee summary');
    const table = screen.getByRole('table', { name: 'Fee breakdown' });
    expect(within(table).getByText('DJ Night tickets (2 × Rs 500)')).toBeInTheDocument();
    expect(within(table).getByText('Rs 2,000')).toBeInTheDocument();
    await next(user, /Continue to payment/);
    await pay(user);
    await heading('You’re registered');
    const [entry] = services.store.getState().registrations;
    expect(entry?.team?.members).toHaveLength(3);
    expect(entry?.team?.teamName).toBe('');
    expect(entry?.socialEntitlement).toBe('addon');
    expect(entry?.team?.members.map((member) => member.djNight)).toEqual([false, true, false]);
    expect(entry?.quote.total).toBe(2000);
  });

  it('registers a Launchpad Live team without a pitch deck and says it comes later', async () => {
    const notice =
      'Pitch deck submission is mandatory for Launchpad Live. Submission instructions and the deadline will be communicated separately by the organizers.';
    const { user, services } = setup('/register?competition=launchpad-live');
    await chooseEntry(user, /^BULC student/);
    await fillPersonal(user);
    await heading('Competition');
    expect(screen.getByText(notice)).toBeInTheDocument();
    expect(screen.queryByLabelText('Pitch deck')).not.toBeInTheDocument();
    await user.type(screen.getByLabelText('Team name'), 'Demo Founders');
    await user.type(
      screen.getByLabelText('Short startup description'),
      'Problem, solution, beneficiaries and impact.',
    );
    await user.type(screen.getByLabelText(/Prototype or demo link/), 'https://example.com/demo');
    await next(user);
    await heading('DJ Night ticket');
    await next(user);
    await heading('Fee summary');
    await next(user, /Continue to payment/);
    await pay(user);
    await heading('You’re registered');
    expect(screen.getByText(notice)).toBeInTheDocument();
    const [entry] = services.store.getState().registrations;
    expect(entry?.pitch).toBeNull();
    expect(entry?.quote.total).toBe(1000);
    expect(entry?.team?.prototypeLink).toBe('https://example.com/demo');
  });

  it('replaces the wizard with a closed notice when registration is closed', async () => {
    const services = createMockServices();
    services.demo?.applyScenario('registration-closed');
    setup('/register', services);
    expect(await screen.findByText('Registration is closed')).toBeInTheDocument();
    expect(screen.queryByRole('radio')).not.toBeInTheDocument();
  });

  it('labels the page as a demo and keeps PII out of the URL', async () => {
    const { user, router } = setup('/register?competition=ctf');
    expect(await screen.findByText('Demo registration')).toBeInTheDocument();
    await chooseEntry(user, /^BULC student/);
    await fillPersonal(user);
    expect(router.state.location.search).toBe('?competition=ctf');
    expect(router.state.location.search).not.toMatch(/@|demo\.user/);
  });
});

describe('discount codes', { timeout: 20_000 }, () => {
  /** BULC Vibe Coding with the DJ Night add-on: Rs 300 + Rs 500. */
  async function toSummary(user: UserEvent) {
    await chooseEntry(user, /^BULC student/);
    await fillPersonal(user);
    await heading('Competition');
    await next(user);
    await heading('DJ Night ticket');
    await user.click(screen.getByRole('radio', { name: /Yes, add DJ Night ticket \(\+Rs 500\)/ }));
    await next(user);
    await heading('Fee summary');
  }

  async function applyCode(user: UserEvent, code: string) {
    await user.type(screen.getByRole('textbox', { name: /Discount code/ }), code);
    await user.click(screen.getByRole('button', { name: 'Apply' }));
  }

  const breakdown = () => screen.getByRole('table', { name: 'Fee breakdown' });

  function servicesWithCoupons() {
    const services = createMockServices();
    services.demo?.applyScenario('demo-coupons');
    return services;
  }

  it('applies a code, shows the discount line and records it on submission', async () => {
    const { user, services } = setup('/register?competition=vibe-coding', servicesWithCoupons());
    await toSummary(user);
    await applyCode(user, 'demo-fixed100');

    expect(await screen.findByText(/applied\./)).toHaveTextContent(
      'Discount code DEMO-FIXED100 applied.',
    );
    expect(within(breakdown()).getByText('−Rs 100')).toBeInTheDocument();
    expect(within(breakdown()).getByText('Rs 700')).toBeInTheDocument();

    await next(user, /Continue to payment/);
    await pay(user);
    await heading('You’re registered');
    const [record] = services.store.getState().registrations;
    expect(record?.quote.total).toBe(700);
    expect(record?.quote.discount?.code).toBe('DEMO-FIXED100');
  });

  it('shows an inline error for an invalid code and keeps the total', async () => {
    const { user } = setup('/register?competition=vibe-coding', servicesWithCoupons());
    await toSummary(user);
    await applyCode(user, 'DEMO-EXPIRED');
    const field = screen.getByRole('textbox', { name: /Discount code/ });
    await waitFor(() =>
      expect(field).toHaveAccessibleDescription(/This discount code has expired/),
    );
    expect(within(breakdown()).getByText('Rs 800')).toBeInTheDocument();
    expect(within(breakdown()).queryByText(/^−Rs/)).not.toBeInTheDocument();
  });

  it('removes an applied code and restores the total', async () => {
    const { user } = setup('/register?competition=vibe-coding', servicesWithCoupons());
    await toSummary(user);
    await applyCode(user, 'DEMO-COMP10');
    expect(await within(breakdown()).findByText('Rs 770')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Remove code' }));
    expect(within(breakdown()).getByText('Rs 800')).toBeInTheDocument();
    expect(screen.getByRole('textbox', { name: /Discount code/ })).toBeInTheDocument();
  });

  it('re-checks the code when the selection changes', async () => {
    const { user } = setup('/register?competition=vibe-coding', servicesWithCoupons());
    await toSummary(user);
    await applyCode(user, 'DEMO-COMP10');
    expect(await within(breakdown()).findByText('Rs 770')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Edit dj night ticket' }));
    await heading('DJ Night ticket');
    await user.click(screen.getByRole('radio', { name: 'No, competition registration only' }));
    await next(user);
    await heading('Fee summary');
    // Rs 300 less 10%: the old Rs 770 is never shown for the new selection.
    expect(await within(breakdown()).findByText('Rs 270')).toBeInTheDocument();
    expect(within(breakdown()).queryByText('Rs 770')).not.toBeInTheDocument();
    expect(screen.getByText(/applied\./)).toHaveTextContent('DEMO-COMP10');
  });

  it('removes a code that no longer applies after the selection changes', async () => {
    const services = createMockServices();
    services.demo?.applyScenario('demo-coupons');
    services.store.setState((state) => ({
      ...state,
      coupons: state.coupons.map((coupon) =>
        coupon.code === 'DEMO-FIXED100' ? { ...coupon, components: 'dj' as const } : coupon,
      ),
    }));
    const { user } = setup('/register?competition=vibe-coding', services);
    await toSummary(user);
    await applyCode(user, 'DEMO-FIXED100');
    expect(await within(breakdown()).findByText('Rs 700')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Edit dj night ticket' }));
    await heading('DJ Night ticket');
    await user.click(screen.getByRole('radio', { name: 'No, competition registration only' }));
    await next(user);
    await heading('Fee summary');
    const field = await screen.findByRole('textbox', { name: /Discount code/ });
    await waitFor(() =>
      expect(field).toHaveAccessibleDescription(/Discount code DEMO-FIXED100 was removed/),
    );
    // The line and the total are both Rs 300, with no discount line.
    expect(within(breakdown()).getAllByText('Rs 300')).toHaveLength(2);
    expect(within(breakdown()).queryByText(/^−Rs/)).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Continue to payment/ })).toBeEnabled();
  });

  it('refuses a code that would leave nothing to pay (D14)', async () => {
    const { user } = setup('/register?competition=vibe-coding', servicesWithCoupons());
    await toSummary(user);
    await applyCode(user, 'DEMO-FULL');
    expect(await screen.findByText(/can’t reduce your total to zero/)).toBeInTheDocument();
    expect(screen.queryByText('Nothing to pay')).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Continue to payment/ })).toBeEnabled();
  });
});
