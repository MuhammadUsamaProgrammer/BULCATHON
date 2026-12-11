import { expect, test } from '@playwright/test';
import {
  applyScenario,
  clientNavigate,
  continueStep,
  expectStep,
  payAndSubmit,
  startRegistration,
  totalDue,
} from './helpers';

test.describe('registration scenarios', () => {
  test('standalone DJ Night ticket for a student from another university', async ({ page }) => {
    await page.goto('/register?mode=social');
    await startRegistration(page, /DJ Night ticket only/, {
      socialAffiliation: /No, another university/,
    });
    await expectStep(page, 'DJ Night ticket');
    await expect(page.getByText('Competition (not needed)')).toBeVisible();
    await continueStep(page);
    expect(await totalDue(page)).toBe('Rs 1,000');
    await payAndSubmit(page);
    await expect(page.getByText('DJ Night ticket only')).toBeVisible();
  });

  test('Launchpad Live team of 1 (BULC) costs Rs 1,000', async ({ page }) => {
    await page.goto('/register?competition=launchpad-live');
    await startRegistration(page, /^BULC student/);
    await expectStep(page, 'Competition');
    await expect(page.getByText('1 member', { exact: true })).toBeVisible();
    await page.getByLabel('Team name').fill('Solo Founders');
    await page.getByLabel('Startup or idea name').fill('Demo Idea');
    await page.getByLabel('Short description').fill('A synthetic pitch.');
    await continueStep(page);
    await expect(page.getByText('Team DJ Night ticket policy TBC')).toBeVisible();
    await continueStep(page);
    expect(await totalDue(page)).toBe('Rs 1,000');
    await payAndSubmit(page);
  });

  test('Launchpad Live team of 4 (other universities) shows the unresolved coverage notice', async ({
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
      await page.getByLabel(`Member ${n} university`).fill('Demo University of Technology');
    }
    await page.getByLabel('Startup or idea name').fill('Demo Idea');
    await page.getByLabel('Short description').fill('A synthetic pitch.');
    await continueStep(page);
    await continueStep(page);
    expect(await totalDue(page)).toBe('Rs 2,500');
    await expect(page.getByText('Policy not yet confirmed')).toBeVisible();
    await payAndSubmit(page);
  });

  test('PUBG Mobile requires exactly four players and charges one flat fee', async ({ page }) => {
    await page.goto('/register?competition=pubg-mobile');
    await startRegistration(page, /^BULC student/);
    await expectStep(page, 'Competition');
    await page.getByLabel('Squad name').fill('Demo Squad');
    await continueStep(page);
    await expect(page.getByLabel('Your in-game name / ID')).toBeFocused();
    await page.getByLabel('Your in-game name / ID').fill('Cap1');
    for (const n of [2, 3, 4]) {
      await page.getByLabel(`Member ${n} name`).fill(`Player ${n}`);
      await page.getByLabel(`Member ${n} WhatsApp number`).fill(`0300 77700${n}${n}`);
      await page.getByLabel(`Member ${n} in-game name / ID`).fill(`P${n}`);
    }
    await continueStep(page);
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
