// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { isProductionDeployment, testRegistrationsAllowed } from './env';

describe('test registrations', () => {
  const emulator = { FIRESTORE_EMULATOR_HOST: '127.0.0.1:8080' };

  it('are allowed only against the Firestore emulator', () => {
    expect(testRegistrationsAllowed(emulator)).toBe(true);
    expect(testRegistrationsAllowed({})).toBe(false);
    expect(testRegistrationsAllowed({ FIRESTORE_EMULATOR_HOST: ' ' })).toBe(false);
  });

  it('are refused on every Vercel deployment, even with an emulator host set', () => {
    for (const VERCEL_ENV of ['production', 'preview', 'development']) {
      expect(testRegistrationsAllowed({ VERCEL_ENV })).toBe(false);
      expect(testRegistrationsAllowed({ ...emulator, VERCEL_ENV })).toBe(false);
    }
    expect(isProductionDeployment({ VERCEL_ENV: 'production' })).toBe(true);
  });
});
