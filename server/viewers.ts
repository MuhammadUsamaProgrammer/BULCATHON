import type { UserRecord } from 'firebase-admin/auth';
import { VIEWER_CLAIM } from './admin';
import type { ServerConfig } from './env';
import { adminAuth } from './firebase';
import { httpError } from './http';

/**
 * Read-only viewer accounts. The Firebase Auth account itself is created in
 * the Firebase console (there is no public sign-up here); the super admin
 * then grants or removes the viewer role, which is a custom claim written
 * with the Admin SDK. Nobody can grant a role to themselves.
 */
export interface ViewerAccount {
  uid: string;
  email: string | null;
  disabled: boolean;
  lastSignIn: string | null;
}

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function toAccount(user: UserRecord): ViewerAccount {
  return {
    uid: user.uid,
    email: user.email ?? null,
    disabled: user.disabled,
    lastSignIn: user.metadata.lastSignInTime ?? null,
  };
}

const isViewer = (user: UserRecord) => user.customClaims?.[VIEWER_CLAIM] === 'viewer';

export async function listViewers(config: ServerConfig): Promise<ViewerAccount[]> {
  const auth = adminAuth(config);
  const viewers: ViewerAccount[] = [];
  let pageToken: string | undefined;
  do {
    const page = await auth.listUsers(1000, pageToken);
    viewers.push(...page.users.filter(isViewer).map(toAccount));
    pageToken = page.pageToken;
  } while (pageToken);
  return viewers.sort((a, b) => (a.email ?? '').localeCompare(b.email ?? ''));
}

export async function grantViewer(config: ServerConfig, rawEmail: unknown): Promise<ViewerAccount> {
  const email = typeof rawEmail === 'string' ? rawEmail.trim().toLowerCase() : '';
  if (!EMAIL.test(email) || email.length > 254) {
    throw httpError('validation', 'Enter the viewer’s email address.', {
      fieldErrors: { email: 'Enter a valid email address.' },
    });
  }
  const auth = adminAuth(config);
  const user = await auth.getUserByEmail(email).catch(() => null);
  if (!user) {
    throw httpError(
      'not_found',
      'No account uses this email. Create it first in Firebase console → Authentication → Users.',
    );
  }
  if (user.uid === config.adminUid) {
    throw httpError('validation', 'This is the super admin account; it already has full access.');
  }
  await auth.setCustomUserClaims(user.uid, { ...user.customClaims, [VIEWER_CLAIM]: 'viewer' });
  return toAccount(await auth.getUser(user.uid));
}

/** Removes the role and signs the account out everywhere. */
export async function revokeViewer(config: ServerConfig, uid: string): Promise<{ uid: string }> {
  if (uid === config.adminUid) {
    throw httpError('validation', 'The super admin account cannot be changed here.');
  }
  const auth = adminAuth(config);
  const user = await auth.getUser(uid).catch(() => null);
  if (!user || !isViewer(user)) throw httpError('not_found', 'Viewer not found.');
  const claims = Object.fromEntries(
    Object.entries(user.customClaims ?? {}).filter(([key]) => key !== VIEWER_CLAIM),
  );
  await auth.setCustomUserClaims(uid, Object.keys(claims).length > 0 ? claims : null);
  await auth.revokeRefreshTokens(uid);
  return { uid };
}
