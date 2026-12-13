/**
 * Server configuration from Vercel environment variables. Values are never
 * logged or returned; `missingServerConfig` reports only variable names.
 */
export interface ServerConfig {
  projectId: string;
  clientEmail: string;
  privateKey: string;
  googleClientId: string;
  googleClientSecret: string;
  googleRefreshToken: string;
  adminUid: string;
}

const REQUIRED = {
  projectId: 'FIREBASE_PROJECT_ID',
  clientEmail: 'FIREBASE_CLIENT_EMAIL',
  privateKey: 'FIREBASE_PRIVATE_KEY',
  googleClientId: 'GOOGLE_CLIENT_ID',
  googleClientSecret: 'GOOGLE_CLIENT_SECRET',
  googleRefreshToken: 'GOOGLE_REFRESH_TOKEN',
  adminUid: 'ADMIN_UID',
} as const satisfies Record<keyof ServerConfig, string>;

export function missingServerConfig(env: NodeJS.ProcessEnv = process.env): string[] {
  return Object.values(REQUIRED).filter((name) => !env[name]?.trim());
}

/** The configuration, or `null` when any variable is missing. */
export function readServerConfig(env: NodeJS.ProcessEnv = process.env): ServerConfig | null {
  if (missingServerConfig(env).length > 0) return null;
  const value = (key: keyof ServerConfig) => (env[REQUIRED[key]] ?? '').trim();
  return {
    projectId: value('projectId'),
    clientEmail: value('clientEmail'),
    // Vercel stores the key with literal "\n" sequences; restore real newlines.
    privateKey: value('privateKey').replace(/\\n/g, '\n'),
    googleClientId: value('googleClientId'),
    googleClientSecret: value('googleClientSecret'),
    googleRefreshToken: value('googleRefreshToken'),
    adminUid: value('adminUid'),
  };
}

/** True only on the production deployment; previews never accept real data. */
export function isProductionDeployment(env: NodeJS.ProcessEnv = process.env): boolean {
  return env.VERCEL_ENV === 'production';
}

/**
 * Organizer test registrations (submitting with an organizer token while
 * registration is closed, and deleting those records again) exist only
 * against the Firestore emulator, for local runs and automated tests. Every
 * Vercel deployment refuses them, whatever its Firestore credentials.
 */
export function testRegistrationsAllowed(env: NodeJS.ProcessEnv = process.env): boolean {
  return Boolean(env.FIRESTORE_EMULATOR_HOST?.trim()) && !env.VERCEL_ENV;
}
