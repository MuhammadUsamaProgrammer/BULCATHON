import AxeBuilder from '@axe-core/playwright';
import { expect, type Page } from '@playwright/test';

export const PNG = {
  name: 'demo-proof.png',
  mimeType: 'image/png',
  // 1×1 transparent PNG.
  buffer: Buffer.from(
    '89504E470D0A1A0A0000000D4948445200000001000000010806000000' +
      '1F15C4890000000D49444154789C6360000002000100E221BC330000000049454E44AE426082',
    'hex',
  ),
};

/** A tiny synthetic PDF used as a pitch deck. */
export const PDF = {
  name: 'demo-deck.pdf',
  mimeType: 'application/pdf',
  buffer: Buffer.from('%PDF-1.4\n% synthetic demo deck\n%%EOF\n'),
};

export async function continueStep(page: Page, name = /^Continue/) {
  await page.getByRole('button', { name }).click();
}

export async function expectStep(page: Page, title: string) {
  await expect(page.getByRole('heading', { level: 2, name: title })).toBeVisible();
}

/** Step 1 + 2: choose how the person attends and fill synthetic details. */
/**
 * Chooses the fee tier (intent comes from the URL: a competition entry by
 * default, a DJ Night ticket with `?mode=dj-night`) and fills synthetic details.
 */
export async function startRegistration(page: Page, tier: RegExp) {
  await page.getByRole('radio', { name: tier }).check();
  await continueStep(page);
  await expectStep(page, 'Personal details');
  await page.getByRole('button', { name: 'Fill synthetic sample details' }).click();
  await continueStep(page);
}

/** Summary → payment → submit; returns the registration ID. */
export async function payAndSubmit(page: Page): Promise<string> {
  await expectStep(page, 'Fee summary');
  await continueStep(page, /Continue to payment/);
  await expectStep(page, 'Payment');
  await page.getByRole('button', { name: 'Use synthetic payment details' }).click();
  await page.setInputFiles('input[name="payment.screenshot"]', PNG);
  await page.getByRole('button', { name: 'Submit registration' }).click();
  await expectStep(page, 'You’re registered');
  const id = (await page.locator('#registration-receipt .font-mono').textContent())?.trim() ?? '';
  expect(id).toMatch(/^DEMO-BULC-[A-Z2-9]{8}$/);
  return id;
}

/** The total due: the last footer cell (a discount adds a subtotal row above it). */
export async function totalDue(page: Page): Promise<string> {
  const cell = page.getByRole('table', { name: 'Fee breakdown' }).locator('tfoot td').last();
  return (await cell.textContent()) ?? '';
}

/** Applies a demo scenario from the registration page's demo panel. */
export async function applyScenario(page: Page, title: string) {
  await page.getByText('Demo scenarios').click();
  await page.getByRole('button', { name: `Apply: ${title}` }).click();
  await expect(page.getByText(`Applied: ${title}.`)).toBeVisible();
}

/** Client-side navigation that keeps the in-memory demo state. */
export async function clientNavigate(page: Page, path: string) {
  await page.evaluate((target) => {
    window.history.pushState({}, '', target);
    window.dispatchEvent(new PopStateEvent('popstate'));
  }, path);
}

export async function expectNoHorizontalOverflow(page: Page) {
  const [scrollWidth, clientWidth] = await page.evaluate(() => [
    document.documentElement.scrollWidth,
    document.documentElement.clientWidth,
  ]);
  expect(scrollWidth, 'page should not scroll horizontally').toBeLessThanOrEqual(clientWidth);
}

/** WCAG 2.1 A/AA automated checks; returns violations for reporting. */
export async function axeViolations(page: Page) {
  // Measure the settled page, not a frame from an entrance animation.
  // Looping ambient motion (the DJ Night equalizer) never settles, so only
  // finite animations are awaited.
  await page.waitForFunction(() =>
    document
      .getAnimations()
      .every(
        (animation) =>
          animation.playState !== 'running' ||
          animation.effect?.getTiming().iterations === Infinity,
      ),
  );
  const results = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
    .analyze();
  return results.violations.map((violation) => ({
    id: violation.id,
    impact: violation.impact,
    help: violation.help,
    targets: violation.nodes.slice(0, 3).map((node) => node.target.join(' ')),
  }));
}
