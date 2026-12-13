/// <reference types="node" />
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { eventContent } from '@/data/eventContent';

/**
 * Guards for production: server credentials stay on the server, the browser
 * reads only public configuration, and real registration stays off unless
 * the build is explicitly live and the organizers switch it on.
 */
// Vitest runs from the repository root (see package.json scripts).
const root = process.cwd();
const read = (path: string) => readFileSync(join(root, path), 'utf8');

const sourceFiles = readdirSync(join(root, 'src'), { recursive: true, encoding: 'utf8' })
  .filter((file) => /\.(ts|tsx)$/.test(file) && !/\.test\.(ts|tsx)$/.test(file))
  .map((file) => ({ file: file.replace(/\\/g, '/'), text: read(join('src', file)) }));

const VERIFICATION_FILE = 'google70049ef99562599d.html';
const SERVER_SECRETS =
  /FIREBASE_PRIVATE_KEY|FIREBASE_CLIENT_EMAIL|GOOGLE_CLIENT_SECRET|GOOGLE_REFRESH_TOKEN|GOOGLE_CLIENT_ID|ADMIN_UID/;

/** Environment variables each browser file may read (all public). */
const ALLOWED_ENV: Record<string, string> = {
  'app/dataMode.ts': 'DEV|VITE_DATA_MODE',
  'services/live/firebaseConfig.ts':
    'DEV|VITE_FIREBASE_API_KEY|VITE_FIREBASE_AUTH_DOMAIN|VITE_FIREBASE_PROJECT_ID|VITE_FIREBASE_MESSAGING_SENDER_ID|VITE_FIREBASE_APP_ID',
};

describe('production safety', () => {
  it('reads only public environment variables in browser code', () => {
    expect(sourceFiles.length).toBeGreaterThan(50);
    for (const { file, text } of sourceFiles) {
      const allowed = ALLOWED_ENV[file] ?? 'DEV';
      expect(text, file).not.toMatch(new RegExp(`import\\.meta\\.env(?!\\.(${allowed})\\b)`));
      expect(text, file).not.toMatch(/\bprocess\.env\b/);
      expect(text, file).not.toMatch(SERVER_SECRETS);
    }
  });

  it('keeps the Admin SDK on the server and loads Firebase Auth only for organizer sign-in', () => {
    for (const { file, text } of sourceFiles) {
      expect(text, file).not.toMatch(/['"](firebase-admin|googleapis|@google-cloud)/);
      if (file !== 'services/live/liveAuthService.ts') {
        expect(text, file).not.toMatch(/from ['"]firebase\//);
        expect(text, file).not.toMatch(/import\(['"]firebase\//);
      }
    }
    // Only type imports are static; the SDK itself is loaded on demand.
    const auth = read('src/services/live/liveAuthService.ts');
    expect(auth).not.toMatch(/^import (?!type )[^\n]*from 'firebase\//m);
    const pkg = JSON.parse(read('package.json')) as { dependencies: Record<string, string> };
    expect(Object.keys(pkg.dependencies)).toEqual(
      expect.arrayContaining(['firebase', 'firebase-admin']),
    );
  });

  it('keeps live registration off by default, so the site stays a demo', () => {
    expect(eventContent.registration.liveRegistrationEnabled).toBe(false);
    // Only the account confirmed by the organizers on 12 Dec 2026.
    expect(eventContent.payment.methods.map((method) => method.accountNumber)).toEqual([
      '02200010137592730015',
    ]);
    expect(read('src/app/dataMode.ts')).toMatch(/=== 'live' \? 'live' : 'demo'/);
    expect(read('src/app/App.tsx')).toMatch(
      /IS_LIVE_MODE\s*\?\s*createLiveServices\(\)\s*:\s*createMockServices\(/,
    );
  });

  it('ships no autofill, test-registration or organizer test-mode controls', () => {
    for (const { file, text } of sourceFiles) {
      expect(text, file).not.toMatch(
        /fillSample|synthetic sample details|synthetic payment details/,
      );
      expect(text, file).not.toMatch(
        /test-registrations|deleteTestRegistrations|organizerTestMode/,
      );
    }
    // Registration submissions never carry the organizer's token.
    expect(read('src/services/live/liveRegistrationService.ts')).not.toMatch(/token|auth/i);
  });

  it('denies all direct Firestore access from browsers', () => {
    expect(read('firestore.rules')).toMatch(
      /match \/\{document=\*\*\} \{\s*allow read, write: if false;\s*\}/,
    );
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
    // Vercel serves existing files before rewrites: /api/* goes to the function,
    // everything else falls back to the SPA.
    expect(vercel.rewrites).toEqual([
      { source: '/api/(.*)', destination: '/api/index' },
      { source: '/((?!api/).*)', destination: '/index.html' },
    ]);
    expect(vercel.redirects).toBeUndefined();
    // cleanUrls would redirect the .html URL away from the exact path Google checks.
    expect(vercel.cleanUrls).not.toBe(true);
  });
});
