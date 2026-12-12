import { expect, test } from '@playwright/test';
import {
  clientNavigate,
  continueStep,
  expectStep,
  payAndSubmit,
  startRegistration,
  totalDue,
} from './helpers';

test('participant registers for CTF and an organizer approves the payment', async ({ page }) => {
  const consoleErrors: string[] = [];
  page.on('console', (message) => message.type() === 'error' && consoleErrors.push(message.text()));
  page.on('pageerror', (error) => consoleErrors.push(error.message));

  // Home → competitions with a category filter.
  await page.goto('/');
  await expect(page.getByRole('heading', { level: 1, name: /BULCATHON\s*2026/ })).toBeVisible();
  await expect(page.getByText('Wednesday, 16 December 2026').first()).toBeVisible();
  await page.getByRole('link', { name: 'Explore Competitions' }).click();
  await page
    .getByRole('group', { name: 'Filter by category' })
    .getByRole('button', { name: /^Tech/ })
    .click();
  await expect(
    page.getByRole('region', { name: 'Competition results' }).locator('[data-competition-id]'),
  ).toHaveCount(4);

  // Detail page (no public seat count, F06) → preselected registration.
  await page.getByRole('link', { name: 'View details for Capture the Flag' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Capture the Flag' })).toBeVisible();
  await expect(page.getByText(/seats? left/i)).toHaveCount(0);
  await page.getByRole('link', { name: 'Register for this competition' }).first().click();
  await expect(page).toHaveURL(/\/register\?competition=ctf$/);
  await expect(page.getByText('Registering for Capture the Flag')).toBeVisible();

  // Wizard: BULC student, DJ Night add-on, Rs 800, demo payment.
  await startRegistration(page, /^BULC student/);
  await expectStep(page, 'Competition');
  await expect(page.getByRole('radio', { name: /Capture the Flag/ })).toBeChecked();
  await continueStep(page);
  await expectStep(page, 'DJ Night ticket');
  await page.getByRole('radio', { name: /Yes, add DJ Night ticket \(\+Rs 500\)/ }).check();
  await continueStep(page);
  expect(await totalDue(page)).toBe('Rs 800');
  const id = await payAndSubmit(page);
  await expect(
    page.locator('#registration-receipt').getByText('Pending verification'),
  ).toBeVisible();
  await expect(page.getByText('Demo confirmation')).toBeVisible();

  // Organizer demo: sign in, find the registration, approve.
  await page.getByRole('link', { name: 'Open the organizer demo' }).click();
  await page.getByRole('button', { name: 'Continue as demo organizer' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Dashboard' })).toBeVisible();
  await page.getByLabel('Search ID, name, email, phone or code').fill(id);
  await page.getByRole('link', { name: id }).click();
  await expect(page.getByRole('heading', { level: 1, name: id })).toBeVisible();
  await page.getByRole('button', { name: 'Approve payment' }).click();
  await page
    .getByRole('dialog', { name: 'Approve this payment?' })
    .getByRole('button', { name: 'Confirm approval' })
    .click();
  await expect(page.getByText(/Payment approved/)).toBeVisible();
  await expect(page.getByRole('button', { name: 'Approve payment' })).toHaveCount(0);

  // Status updates; capacity stays internal.
  await page.getByRole('link', { name: 'Back to dashboard' }).click();
  await page.getByLabel('Search ID, name, email, phone or code').fill(id);
  await expect(
    page.getByRole('row', { name: new RegExp(id) }).getByText('Confirmed'),
  ).toBeVisible();
  await clientNavigate(page, '/competitions/ctf');
  await expect(page.getByRole('heading', { level: 1, name: 'Capture the Flag' })).toBeVisible();
  await expect(page.getByText(/seats? left/i)).toHaveCount(0);

  expect(consoleErrors).toEqual([]);
});
