/// <reference types="node" />
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { eventContent } from '@/data/eventContent';

/**
 * Guards for the preview while Phase 2 is not authorized: environment
 * variables configured on Vercel for the backend must not reach the browser
 * bundle or switch on unfinished backend code.
 */
// Vitest runs from the repository root (see package.json scripts).
const root = process.cwd();
const read = (path: string) => readFileSync(join(root, path), 'utf8');

const sourceFiles = readdirSync(join(root, 'src'), { recursive: true, encoding: 'utf8' })
  .filter((file) => /\.(ts|tsx)$/.test(file) && !/\.test\.(ts|tsx)$/.test(file))
  .map((file) => ({ file, text: read(join('src', file)) }));

const VERIFICATION_FILE = 'google70049ef99562599d.html';

describe('production safety', () => {
  it('reads no environment variables in browser code except the build mode and data mode', () => {
    expect(sourceFiles.length).toBeGreaterThan(50);
    for (const { file, text } of sourceFiles) {
      const allowed = file.replace(/\\/g, '/') === 'app/dataMode.ts' ? 'DEV|VITE_DATA_MODE' : 'DEV';
      expect(text, file).not.toMatch(new RegExp(`import\\.meta\\.env(?!\\.(${allowed})\\b)`));
      expect(text, file).not.toMatch(/\bprocess\.env\b/);
    }
  });

  it('bundles no Firebase or Google API client and has no serverless functions', () => {
    for (const { file, text } of sourceFiles) {
      expect(text, file).not.toMatch(/from ['"](firebase|firebase-admin|googleapis|@google-cloud)/);
    }
    const pkg = JSON.parse(read('package.json')) as {
      dependencies: Record<string, string>;
      devDependencies: Record<string, string>;
    };
    const installed = Object.keys({ ...pkg.dependencies, ...pkg.devDependencies });
    expect(installed.filter((name) => /firebase|googleapis|@google-cloud/.test(name))).toEqual([]);
    expect(existsSync(join(root, 'api'))).toBe(false);
  });

  it('keeps live registration off, so the site stays a demo', () => {
    expect(eventContent.registration.liveRegistrationEnabled).toBe(false);
    // Only the account confirmed by the organizers on 12 Dec 2026.
    expect(eventContent.payment.methods.map((method) => method.accountNumber)).toEqual([
      '02200010137592730015',
    ]);
    expect(read('src/app/App.tsx')).toMatch(/createMockServices\(/);
  });

  it('ships the Google verification file unchanged and lets Vercel serve it directly', () => {
    expect(read(`public/${VERIFICATION_FILE}`)).toBe(
      `google-site-verification: ${VERIFICATION_FILE}`,
    );
    const vercel = JSON.parse(read('vercel.json')) as {
      rewrites: { source: string; destination: string }[];
      redirects?: unknown[];
      cleanUrls?: boolean;
    };
    // Vercel serves existing files before rewrites; only the SPA fallback is configured.
    expect(vercel.rewrites).toEqual([{ source: '/(.*)', destination: '/index.html' }]);
    expect(vercel.redirects).toBeUndefined();
    // cleanUrls would redirect the .html URL away from the exact path Google checks.
    expect(vercel.cleanUrls).not.toBe(true);
  });
});
