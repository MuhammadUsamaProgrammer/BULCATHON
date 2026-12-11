import { readFileSync } from 'node:fs';
import { expect, test } from '@playwright/test';
import { expectNoHorizontalOverflow } from './helpers';

/** U9: Google ownership verification and the public legal pages. */
const VERIFICATION_FILE = 'google70049ef99562599d.html';

test.describe('Google site ownership verification', () => {
  test('the verification file is served from the root, byte for byte', async ({ request }) => {
    const expected = readFileSync(new URL(`../public/${VERIFICATION_FILE}`, import.meta.url));
    const response = await request.get(`/${VERIFICATION_FILE}`);
    expect(response.status()).toBe(200);
    expect(response.headers()['content-type']).toMatch(/^text\/html/);
    const body = await response.body();
    expect(body.equals(expected)).toBe(true);
    expect(body.toString('utf8')).toBe(`google-site-verification: ${VERIFICATION_FILE}`);
    expect(body.toString('utf8')).not.toContain('<div id="root">');
  });

  test('an unknown .html path still falls back to the app, not the verification file', async ({
    request,
  }) => {
    const response = await request.get('/google00000000000000.html');
    expect(await response.text()).not.toContain('google-site-verification');
  });
});

test.describe('legal pages', () => {
  for (const [path, title] of [
    ['/privacy', 'Privacy Policy'],
    ['/terms', 'Terms & Conditions'],
  ] as const) {
    test(`${path} loads directly, without signing in`, async ({ page }) => {
      const response = await page.goto(path);
      expect(response?.status()).toBe(200);
      await expect(page.getByRole('heading', { level: 1, name: title })).toBeVisible();
      await expect(page).toHaveTitle(`${title} · BULCATHON 2026`);
      await expect(page.getByRole('note', { name: 'Preview build' })).toBeVisible();
      await expect(page.getByText('Last updated 12 December 2026')).toBeVisible();
    });
  }

  test('the footer links to both documents from the home page', async ({ page }) => {
    await page.goto('/');
    const legal = page.getByRole('navigation', { name: 'Legal' });
    await legal.getByRole('link', { name: 'Privacy Policy' }).click();
    await expect(page).toHaveURL(/\/privacy$/);
    await expect(page.getByRole('heading', { level: 1, name: 'Privacy Policy' })).toBeVisible();
    await page
      .getByRole('navigation', { name: 'Legal' })
      .getByRole('link', {
        name: 'Terms & Conditions',
      })
      .click();
    await expect(page).toHaveURL(/\/terms$/);
    await expect(page.getByRole('heading', { level: 1, name: 'Terms & Conditions' })).toBeVisible();
  });

  test('contents links jump to their section', async ({ page }) => {
    await page.goto('/privacy');
    await page
      .getByRole('navigation', { name: 'On this page' })
      .getByRole('link', { name: /Google user data/ })
      .click();
    await expect(page).toHaveURL(/#google-user-data$/);
    await expect(
      page.getByRole('heading', { level: 2, name: 'Google user data' }),
    ).toBeInViewport();
  });

  for (const width of [320, 390, 1440]) {
    test(`both documents fit a ${width}px screen`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 });
      for (const path of ['/privacy', '/terms']) {
        await page.goto(path);
        await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
        await expectNoHorizontalOverflow(page);
        await page.screenshot({
          path: `e2e-results/screenshots/${width}-legal${path.replace('/', '-')}.png`,
          fullPage: true,
        });
      }
    });
  }
});
