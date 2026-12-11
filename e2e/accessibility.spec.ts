import { expect, test, type Page } from '@playwright/test';
import { axeViolations, continueStep, expectStep } from './helpers';

const PUBLIC_ROUTES = [
  '/',
  '/competitions',
  '/competitions/vibe-coding',
  '/competitions/launchpad-live',
  '/sessions',
  '/dj-night',
  '/organizers',
  '/fees-prizes',
  '/rules',
  '/faq',
  '/register',
  '/privacy',
  '/terms',
  '/missing-page',
];

async function signInAdmin(page: Page) {
  await page.goto('/admin/login');
  await page.getByRole('button', { name: 'Continue as demo organizer' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Dashboard' })).toBeVisible();
}

test.describe('automated accessibility (axe, WCAG 2.1 A/AA)', () => {
  for (const path of PUBLIC_ROUTES) {
    test(`no violations on ${path}`, async ({ page }) => {
      await page.goto(path);
      await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
      expect(await axeViolations(page)).toEqual([]);
    });
  }

  test('no violations across wizard steps, including error states', async ({ page }) => {
    await page.goto('/register?competition=launchpad-live');
    await page.getByRole('radio', { name: /^BULC student/ }).check();
    await continueStep(page);
    await expectStep(page, 'Personal details');
    await continueStep(page);
    await expect(page.getByText('Full name is required.')).toBeVisible();
    expect(await axeViolations(page)).toEqual([]);
    await page.getByRole('button', { name: 'Fill synthetic sample details' }).click();
    await continueStep(page);
    await expectStep(page, 'Competition');
    await page.getByRole('button', { name: 'Add a team member' }).click();
    await page.getByRole('radio', { name: 'Another university' }).check();
    await expect(page.getByLabel('Member 2 CNIC number')).toBeVisible();
    await continueStep(page);
    await expect(page.getByText('Pitch deck is required.')).toBeVisible();
    expect(await axeViolations(page)).toEqual([]);
  });

  test('no violations on admin screens and dialogs', async ({ page }) => {
    await signInAdmin(page);
    expect(await axeViolations(page)).toEqual([]);
    await page.getByRole('link', { name: 'DEMO-BULC-H3VN6ZJE' }).click();
    await expect(page.getByRole('heading', { level: 1, name: 'DEMO-BULC-H3VN6ZJE' })).toBeVisible();
    expect(await axeViolations(page)).toEqual([]);
    await page.getByRole('button', { name: 'Reject payment' }).click();
    await expect(page.getByRole('dialog', { name: 'Reject this payment?' })).toBeVisible();
    expect(await axeViolations(page)).toEqual([]);
    await page.keyboard.press('Escape');
    await page.getByRole('link', { name: 'Settings' }).click();
    await expect(page.getByRole('heading', { level: 1, name: 'Settings' })).toBeVisible();
    expect(await axeViolations(page)).toEqual([]);
  });

  test('no violations on discount code management', async ({ page }) => {
    await signInAdmin(page);
    await page.getByRole('link', { name: 'Discount codes' }).click();
    await expect(page.getByRole('heading', { level: 1, name: 'Discount codes' })).toBeVisible();
    expect(await axeViolations(page)).toEqual([]);
    await page.getByRole('button', { name: 'Add synthetic DEMO- codes' }).click();
    await expect(page.getByRole('rowheader', { name: /DEMO-10OFF/ })).toBeVisible();
    expect(await axeViolations(page)).toEqual([]);
    await page.getByRole('button', { name: 'New code' }).click();
    await page.getByRole('button', { name: 'Create code' }).click();
    await expect(page.getByText('Some coupon details need attention.')).toBeVisible();
    expect(await axeViolations(page)).toEqual([]);
    await page.getByRole('button', { name: 'Cancel', exact: true }).click();
    await page.getByRole('button', { name: 'Disable DEMO-10OFF' }).click();
    await expect(page.getByRole('dialog', { name: 'Disable DEMO-10OFF?' })).toBeVisible();
    expect(await axeViolations(page)).toEqual([]);
  });
});

test.describe('keyboard and focus', () => {
  test('skip link is first and moves focus to the main content', async ({ page }) => {
    await page.goto('/competitions');
    await page.keyboard.press('Tab');
    const skip = page.getByRole('link', { name: 'Skip to main content' });
    await expect(skip).toBeFocused();
    await expect(skip).toBeVisible();
    await page.keyboard.press('Enter');
    await expect(page).toHaveURL(/#main$/);
  });

  test('focus is visible on interactive elements', async ({ page }) => {
    await page.goto('/');
    // Tab only once the page has rendered, not while content is loading.
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    await page.keyboard.press('Tab');
    await page.keyboard.press('Tab');
    const outline = await page.evaluate(() => {
      const element = document.activeElement as HTMLElement;
      const style = getComputedStyle(element);
      return { style: style.outlineStyle, width: style.outlineWidth };
    });
    expect(outline.style).not.toBe('none');
    expect(parseFloat(outline.width)).toBeGreaterThanOrEqual(2);
  });

  test('mobile menu works with the keyboard and closes on Escape', async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 800 });
    await page.goto('/');
    const toggle = page.getByRole('button', { name: 'Open menu' });
    await toggle.focus();
    await page.keyboard.press('Enter');
    await expect(page.getByRole('navigation', { name: 'Mobile' })).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(page.getByRole('navigation', { name: 'Mobile' })).toBeHidden();
    await expect(page.getByRole('button', { name: 'Open menu' })).toBeFocused();
    await page.keyboard.press('Enter');
    await page
      .getByRole('navigation', { name: 'Mobile' })
      .getByRole('link', { name: 'Sessions' })
      .click();
    await expect(page.getByRole('heading', { level: 1, name: 'Sessions' })).toBeVisible();
    await expect(page.getByRole('navigation', { name: 'Mobile' })).toBeHidden();
  });

  test('the first wizard steps can be completed with the keyboard alone', async ({ page }) => {
    await page.goto('/register?mode=dj-night');
    const bulc = page.getByRole('radio', { name: /^BULC student/ });
    await bulc.focus();
    await page.keyboard.press('Space');
    await expect(bulc).toBeChecked();
    await page.keyboard.press('Enter');
    await expectStep(page, 'Personal details');
    await expect(page.getByRole('heading', { level: 2, name: 'Personal details' })).toBeFocused();
  });

  test('category filters keep focus while results change', async ({ page }) => {
    await page.goto('/competitions');
    const gaming = page
      .getByRole('group', { name: 'Filter by category' })
      .getByRole('button', { name: /^Gaming/ });
    await gaming.focus();
    await page.keyboard.press('Enter');
    await expect(gaming).toHaveAttribute('aria-pressed', 'true');
    await expect(gaming).toBeFocused();
  });
});

test('reduced motion stops entrance animation', async ({ browser }) => {
  const context = await browser.newContext({ reducedMotion: 'reduce' });
  const page = await context.newPage();
  await page.goto('/');
  const durations = await page.evaluate(() =>
    [...document.querySelectorAll('.animate-rise, .animate-settle')].map((element) =>
      parseFloat(getComputedStyle(element).animationDuration),
    ),
  );
  expect(durations.length).toBeGreaterThan(0);
  for (const seconds of durations) expect(seconds).toBeLessThan(0.01);
  await context.close();
});
