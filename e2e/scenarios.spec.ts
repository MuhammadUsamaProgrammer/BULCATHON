import { expect, test } from '@playwright/test';
import {
  applyScenario,
  axeViolations,
  clientNavigate,
  continueStep,
  expectStep,
  payAndSubmit,
  startRegistration,
  totalDue,
} from './helpers';

test.describe('registration scenarios', () => {
  test('DJ Night ticket only for a student from another university', async ({ page }) => {
    await page.goto('/register?mode=dj-night');
    await expect(page.getByRole('radio', { name: /DJ Night ticket only/ })).toBeChecked();
    await startRegistration(page, /^Student from another university/);
    // Competition and add-on steps are skipped.
    expect(await totalDue(page)).toBe('Rs 1,000');
    await payAndSubmit(page);
    await expect(page.getByText('DJ Night ticket only')).toBeVisible();
  });

  test('Launchpad Live BULC team of 2: Rs 1,000, plus Rs 500 per selected DJ Night ticket', async ({
    page,
  }) => {
    await page.goto('/register?competition=launchpad-live');
    await startRegistration(page, /^BULC student/);
    await expectStep(page, 'Competition');
    await expect(page.getByText('1 member', { exact: true })).toBeVisible();
    await page.getByRole('button', { name: 'Add a team member' }).click();
    await page.getByLabel('Member 2 name').fill('Sara Synthetic');
    await page.getByLabel('Member 2 email').fill('member2.e2e@example.com');
    await page.getByLabel('Member 2 WhatsApp number').fill('0300 5550022');
    await page.getByLabel('Team name').fill('Duo Founders');
    await page.getByLabel('Short startup description').fill('A synthetic pitch.');
    // The pitch deck is submitted after registration.
    await expect(page.getByLabel('Pitch deck')).toHaveCount(0);
    await expect(page.getByText(/Pitch deck submission is mandatory/)).toBeVisible();
    await continueStep(page);
    // BULC teams pick who attends DJ Night, by name; nobody is selected by default.
    const group = page.getByRole('group', {
      name: 'Select the team members who want to attend DJ Night.',
    });
    const leader = group.getByRole('checkbox', { name: /\(team leader\) — \+Rs 500/ });
    const mate = group.getByRole('checkbox', { name: 'Sara Synthetic — +Rs 500' });
    await expect(leader).not.toBeChecked();
    await expect(mate).not.toBeChecked();
    await leader.check();
    await mate.check();
    await expect(group.getByText('2 DJ Night tickets: +Rs 1,000')).toBeVisible();
    await continueStep(page);
    expect(await totalDue(page)).toBe('Rs 2,000');
    await page.getByRole('button', { name: 'Edit dj night ticket' }).click();
    await leader.uncheck();
    await continueStep(page);
    expect(await totalDue(page)).toBe('Rs 1,500');
    await page.getByRole('button', { name: 'Edit dj night ticket' }).click();
    await mate.uncheck();
    await continueStep(page);
    expect(await totalDue(page)).toBe('Rs 1,000');
    await payAndSubmit(page);
    await expect(page.getByText(/Pitch deck submission is mandatory/)).toBeVisible();
  });

  test('Launchpad Live team of 4 led by an external student: Rs 2,500, teammates inherit the university', async ({
    page,
  }) => {
    await page.goto('/register?competition=launchpad-live');
    await startRegistration(page, /^Student from another university/);
    await expectStep(page, 'Competition');
    for (let i = 0; i < 3; i += 1)
      await page.getByRole('button', { name: 'Add a team member' }).click();
    await expect(page.getByText('4 members', { exact: true })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Add a team member' })).toBeDisabled();
    await page.getByLabel('Team name').fill('Demo Four');
    for (const n of [2, 3, 4]) {
      await page.getByLabel(`Member ${n} name`).fill(`Member ${n}`);
      await page.getByLabel(`Member ${n} email`).fill(`member${n}.e2e@example.com`);
      await page.getByLabel(`Member ${n} WhatsApp number`).fill(`0300 55500${n}${n}`);
      await page.getByLabel(`Member ${n} CNIC number`).fill(`00000-0000000-${n}`);
    }
    await page.getByLabel('Startup or idea name').fill('Demo Idea');
    await page.getByLabel('Short startup description').fill('A synthetic pitch.');
    await expect(page.getByLabel('Member 2 university')).toHaveCount(0);
    await continueStep(page);
    // External teams: DJ Night is included for every member, at no extra charge.
    await expect(page.getByText('DJ Night included for every team member')).toBeVisible();
    await expect(page.getByText(/Member 2, Member 3, Member 4/)).toBeVisible();
    await expect(page.getByRole('checkbox')).toHaveCount(0);
    await continueStep(page);
    expect(await totalDue(page)).toBe('Rs 2,500');
    await payAndSubmit(page);
  });

  test('PUBG Mobile: four players led by the captain, one flat fee', async ({ page }) => {
    await page.goto('/register?competition=pubg-mobile');
    await startRegistration(page, /^BULC student/);
    await expectStep(page, 'Competition');
    await expect(page.getByLabel(/Squad name/)).toHaveCount(0);
    await continueStep(page);
    await expect(page.getByLabel('Member 2 name')).toBeFocused();
    for (const n of [2, 3, 4]) {
      await page.getByLabel(`Member ${n} name`).fill(`Player ${n}`);
      await page.getByLabel(`Member ${n} WhatsApp number`).fill(`0300 77700${n}${n}`);
    }
    // In-game names are optional.
    await page.getByLabel('Member 2 in-game name / ID').fill('P2');
    await continueStep(page);
    // No DJ Night tickets selected: the flat squad fee only.
    await expect(page.getByText('No DJ Night tickets selected.')).toBeVisible();
    await continueStep(page);
    expect(await totalDue(page)).toBe('Rs 1,000');
    await payAndSubmit(page);
  });

  test('MUN delegate (BULC) has the DJ Night ticket included at Rs 1,000', async ({ page }) => {
    await page.goto('/register?competition=mun');
    await startRegistration(page, /^BULC student/);
    await expectStep(page, 'Competition');
    await expect(page.getByLabel(/Prior MUN experience/)).toBeVisible();
    await continueStep(page);
    await expect(page.getByText('DJ Night ticket included', { exact: true })).toBeVisible();
    await continueStep(page);
    expect(await totalDue(page)).toBe('Rs 1,000');
    await payAndSubmit(page);
  });

  test('outsider individual entry (Graphic Designing) is Rs 1,000 with DJ Night included', async ({
    page,
  }) => {
    await page.goto('/register?competition=graphic-design');
    await startRegistration(page, /^Student from another university/);
    await continueStep(page);
    await expect(page.getByText('DJ Night ticket included', { exact: true })).toBeVisible();
    await continueStep(page);
    expect(await totalDue(page)).toBe('Rs 1,000');
    await payAndSubmit(page);
  });

  test('synthetic discount codes: invalid, zero-payable and applied', async ({ page }) => {
    await page.goto('/register?competition=vibe-coding');
    // No codes exist until the demo control adds the synthetic ones.
    await applyScenario(page, 'Add synthetic test coupons');
    await startRegistration(page, /^BULC student/);
    await expectStep(page, 'Competition');
    await continueStep(page);
    await expectStep(page, 'DJ Night ticket');
    await continueStep(page);
    await expectStep(page, 'Fee summary');
    expect(await totalDue(page)).toBe('Rs 300');

    const code = page.getByRole('textbox', { name: /Discount code/ });
    await code.fill('DEMO-OFF');
    await code.press('Enter');
    await expect(page.getByText('This discount code is no longer active.')).toBeVisible();
    expect(await totalDue(page)).toBe('Rs 300');
    expect(await axeViolations(page)).toEqual([]);

    await code.fill('DEMO-FULL');
    await page.getByRole('button', { name: 'Apply', exact: true }).click();
    // D14: a code can never make a paid registration free.
    await expect(page.getByText(/can’t reduce your total to zero/)).toBeVisible();
    expect(await totalDue(page)).toBe('Rs 300');
    expect(await axeViolations(page)).toEqual([]);

    await page.getByRole('textbox', { name: /Discount code/ }).fill('demo-fixed100');
    await page.getByRole('button', { name: 'Apply', exact: true }).click();
    await expect(page.getByText('Discount code DEMO-FIXED100 applied.')).toBeVisible();
    expect(await totalDue(page)).toBe('Rs 200');
    expect(await axeViolations(page)).toEqual([]);
    await payAndSubmit(page);
    await expect(page.getByText('Rs 200').first()).toBeVisible();
  });

  test('sold-out CTF is closed in the wizard and on its page', async ({ page }) => {
    await page.goto('/register');
    await applyScenario(page, 'CTF: sold out');
    await startRegistration(page, /^BULC student/);
    await expectStep(page, 'Competition');
    await expect(page.getByRole('radio', { name: /Capture the Flag/ })).toBeDisabled();
    await clientNavigate(page, '/competitions/ctf');
    await expect(
      page.getByText('Registration for this competition is closed.').first(),
    ).toBeVisible();
    await expect(page.getByText(/seats? taken|sold out/i)).toHaveCount(0);
    await expect(
      page.getByRole('button', { name: 'Registration unavailable' }).first(),
    ).toBeDisabled();
  });

  test('a clashing registration is blocked before payment', async ({ page }) => {
    await page.goto('/register?competition=mun');
    await applyScenario(page, 'Clash with an existing entry');
    await page.getByRole('radio', { name: /^BULC student/ }).check();
    await continueStep(page);
    await page.getByRole('button', { name: 'Fill synthetic sample details' }).click();
    await page.getByLabel('Email').fill('clash.demo@example.com');
    await continueStep(page);
    await expectStep(page, 'Competition');
    await continueStep(page);
    await expect(page.getByRole('alert')).toContainText(
      'already registered for Cloud Quest, which runs at the same time',
    );
  });

  test('closed registration replaces the wizard', async ({ page }) => {
    await page.goto('/register');
    await applyScenario(page, 'All registration closed');
    await expect(page.getByText('Registration is closed')).toBeVisible();
    await expect(page.getByRole('radio')).toHaveCount(0);
  });

  test('unknown routes show the branded 404', async ({ page }) => {
    for (const path of ['/does-not-exist', '/competitions/not-a-competition', '/admin/unknown']) {
      await page.goto(path);
      await expect(page.getByRole('heading', { level: 1, name: 'Page not found' })).toBeVisible();
      await expect(page.getByRole('link', { name: /Back to home/ })).toHaveAttribute('href', '/');
    }
  });
});
