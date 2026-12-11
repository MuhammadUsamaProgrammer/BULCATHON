import { expect, test } from '@playwright/test';
import { expectNoHorizontalOverflow } from './helpers';

const WIDTHS = [320, 375, 390, 768, 1024, 1440];
const SLUGS = [
  'cloud-quest',
  'data-hackathon',
  'vibe-coding',
  'ctf',
  'graphic-design',
  'launchpad-live',
  'mun',
  'chess',
  'tekken',
  'fifa',
  'pubg-mobile',
];
const ROUTES = [
  '/',
  '/competitions',
  '/competitions?category=gaming',
  ...SLUGS.map((slug) => `/competitions/${slug}`),
  '/sessions',
  '/dj-night',
  '/organizers',
  '/fees-prizes',
  '/rules',
  '/faq',
  '/register',
  '/privacy',
  '/terms',
  '/admin/login',
  '/missing-page',
];
const SCREENSHOT_ROUTES = new Set([
  '/',
  '/dj-night',
  '/competitions',
  '/competitions/launchpad-live',
  '/register',
  '/faq',
  '/privacy',
  '/terms',
]);

for (const width of WIDTHS) {
  test(`no horizontal overflow and one H1 per page at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    for (const route of ROUTES) {
      await page.goto(route);
      await expect(page.getByRole('heading', { level: 1 })).toHaveCount(1);
      await expectNoHorizontalOverflow(page);
      if (SCREENSHOT_ROUTES.has(route)) {
        const name = route === '/' ? 'home' : route.slice(1).replace(/[/?=]/g, '-');
        await page.screenshot({
          path: `e2e-results/screenshots/${width}-${name}.png`,
          fullPage: true,
        });
      }
    }
  });
}
