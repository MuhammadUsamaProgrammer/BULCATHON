import { expect, test, type Page } from '@playwright/test';

/**
 * Release checks for the official revision (acceptance checklist, section 8):
 * public copy, links, preselection paths and organizer-only screens.
 */

const PUBLIC_ROUTES = [
  '/',
  '/competitions',
  '/sessions',
  '/dj-night',
  '/organizers',
  '/fees-prizes',
  '/rules',
  '/faq',
  '/register',
  '/privacy',
  '/terms',
];

const COMPETITIONS = [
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

/** Copy the reviewers asked to remove, or that would be invented. */
const FORBIDDEN = [
  /\bseats? (left|remaining|available)\b/i,
  /\b\d+ seats?\b/i,
  /register your seat/i,
  /\bWho:/,
  /\bTBA\b/,
  /social ticket/i,
  /lorem ipsum/i,
];

async function mainText(page: Page) {
  return (await page.locator('body').innerText()).replace(/\s+/g, ' ');
}

test.describe('official revision release checks', () => {
  test('public pages contain no seat counts, placeholders or removed copy', async ({ page }) => {
    for (const route of [...PUBLIC_ROUTES, ...COMPETITIONS.map((id) => `/competitions/${id}`)]) {
      await page.goto(route);
      await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
      const text = await mainText(page);
      for (const pattern of FORBIDDEN) {
        expect(text, `${route} should not match ${pattern}`).not.toMatch(pattern);
      }
    }
  });

  test('key facts: 16 December, Rs 88,000 in prizes, six organizers', async ({ page }) => {
    await page.goto('/');
    expect(await mainText(page)).toMatch(/16 Dec(ember)? 2026/);
    await page.goto('/fees-prizes');
    expect(await mainText(page)).toContain('Rs 88,000');
    await page.goto('/organizers');
    for (const name of ['GDGoC', 'TEDx', 'OWASP', 'RIZQ', 'Debating Society', 'Canva']) {
      expect(await mainText(page)).toContain(name);
    }
  });

  test('every internal link resolves and no link is a placeholder', async ({ page }) => {
    // Crawls every public page; allow more than the default per-test limit.
    test.setTimeout(180_000);
    const seen = new Set<string>();
    const queue = [...PUBLIC_ROUTES];
    while (queue.length) {
      const route = queue.shift() as string;
      if (seen.has(route)) continue;
      seen.add(route);
      await page.goto(route);
      await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
      expect(
        await page.getByRole('heading', { level: 1, name: 'Page not found' }).count(),
        `${route} should exist`,
      ).toBe(0);
      const hrefs = await page
        .locator('a[href]')
        .evaluateAll((links) => links.map((link) => link.getAttribute('href') ?? ''));
      for (const href of hrefs) {
        expect(href, `placeholder link on ${route}`).not.toMatch(/^(#|javascript:)?$/);
        if (!href.startsWith('/') || href.startsWith('//')) continue;
        const path = href.split('#')[0] ?? '';
        if (path.startsWith('/downloads/')) {
          // Public files, not pages: they must be served as themselves, not the app shell.
          if (seen.has(path)) continue;
          seen.add(path);
          const response = await page.request.get(path);
          expect(response.status(), `${path} should be served`).toBe(200);
          expect(response.headers()['content-type'] ?? '', path).not.toContain('text/html');
          continue;
        }
        if (path && !path.startsWith('/admin') && !seen.has(path)) queue.push(path);
      }
    }
    expect(seen.size).toBeGreaterThan(PUBLIC_ROUTES.length);
  });

  test('direct loads of deep links and legacy aliases work', async ({ page }) => {
    for (const [path, heading] of [
      ['/competitions/launchpad-live', /Launchpad Live/],
      ['/social', /DJ Night/],
      ['/societies', /Organizers/],
      ['/competitions?category=business', /Competitions/],
    ] as const) {
      await page.goto(path);
      await expect(page.getByRole('heading', { level: 1, name: heading })).toBeVisible();
    }
  });

  test('all 11 competitions preselect from their page', async ({ page }) => {
    for (const id of COMPETITIONS) {
      await page.goto(`/competitions/${id}`);
      const title = (await page.getByRole('heading', { level: 1 }).innerText()).trim();
      const register = page.locator(`a[href="/register?competition=${id}"]`).first();
      await expect(register).toBeVisible();
      await register.click();
      await expect(page.getByText(`Registering for ${title}`)).toBeVisible();
    }
  });

  test('DJ Night ticket links open a DJ-only registration', async ({ page }) => {
    await page.goto('/dj-night');
    await page.locator('a[href="/register?mode=dj-night"]').first().click();
    await expect(page.getByRole('radio', { name: /DJ Night ticket only/ })).toBeChecked();
  });

  test('organizer screens, including discount codes, require sign-in', async ({ page }) => {
    for (const path of ['/admin', '/admin/coupons', '/admin/settings']) {
      await page.goto(path);
      await expect(
        page.getByRole('heading', { level: 1, name: 'Organizer sign-in' }),
      ).toBeVisible();
      expect(await mainText(page)).not.toMatch(/DEMO-[A-Z0-9]+/);
    }
  });
});
