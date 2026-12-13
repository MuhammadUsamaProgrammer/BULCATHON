import type { Auth, User } from 'firebase/auth';
import type { AdminSession, AuthService } from '../contracts/auth';
import { fail, ok, type Result } from '../contracts/result';
import { apiRequest } from './api';
import { FIREBASE_WEB_CONFIG } from './firebaseConfig';

export interface LiveAuthService extends AuthService {
  getIdToken(): Promise<string | null>;
}

/**
 * Organizer sign-in with Firebase Authentication (email and password). The
 * Firebase SDK loads only when the organizer area is opened. The server
 * checks every request against the organizer account, so a signed-in account that is not
 * the organizer account (super admin or read-only viewer) is signed out again.
 */
/** The server's answer for a signed-in account; the only source of the role. */
interface ServerSession {
  displayName: string;
  role: 'super_admin' | 'viewer';
}

export function createLiveAuthService(onSessionChange?: () => void): LiveAuthService {
  let session: AdminSession | null = null;
  let user: User | null = null;
  let authPromise: Promise<Auth> | null = null;
  const listeners = new Set<() => void>();
  const notify = () => listeners.forEach((listener) => listener());

  const setSession = (next: User | null, server: ServerSession | null) => {
    user = next && server ? next : null;
    session =
      next && server
        ? {
            displayName: server.displayName,
            role: server.role === 'viewer' ? 'viewer' : 'organizer',
            isDemo: false,
          }
        : null;
    notify();
    onSessionChange?.();
  };

  /**
   * A restored sign-in counts only once the server confirms the account's
   * role; an account without one is signed out again.
   */
  const confirmSession = async (auth: Auth, next: User | null) => {
    if (!next) {
      setSession(null, null);
      return;
    }
    const check = await apiRequest<ServerSession>('/api/admin/session', {
      token: await next.getIdToken(),
    });
    if (check.ok) {
      setSession(next, check.data);
      return;
    }
    setSession(null, null);
    if (check.error.code === 'unauthorized') {
      const { signOut } = await import('firebase/auth');
      await signOut(auth);
    }
  };

  const loadAuth = (): Promise<Auth> => {
    authPromise ??= (async () => {
      const [{ initializeApp, getApps }, authModule] = await Promise.all([
        import('firebase/app'),
        import('firebase/auth'),
      ]);
      const app = getApps()[0] ?? initializeApp(FIREBASE_WEB_CONFIG);
      // No popup/redirect resolver: email sign-in needs no Google iframe.
      const auth = authModule.initializeAuth(app, {
        persistence: [authModule.indexedDBLocalPersistence, authModule.browserLocalPersistence],
      });
      authModule.onAuthStateChanged(auth, (next) => void confirmSession(auth, next));
      return auth;
    })();
    return authPromise;
  };

  return {
    getSession: () => session,
    async signInDemo() {
      return fail('unauthorized', 'Demo sign-in is not available on the live site.');
    },
    async signIn(email: string, password: string): Promise<Result<AdminSession>> {
      try {
        const auth = await loadAuth();
        const { signInWithEmailAndPassword, signOut } = await import('firebase/auth');
        const credential = await signInWithEmailAndPassword(auth, email.trim(), password);
        const token = await credential.user.getIdToken();
        const check = await apiRequest<ServerSession>('/api/admin/session', { token });
        if (!check.ok) {
          await signOut(auth);
          return fail('unauthorized', 'This account is not authorized for the organizer area.');
        }
        setSession(credential.user, check.data);
        return ok(session as AdminSession);
      } catch (error) {
        const code = (error as { code?: string }).code ?? '';
        if (/invalid-credential|wrong-password|user-not-found|invalid-email/.test(code)) {
          return fail('unauthorized', 'The email or password is incorrect.');
        }
        if (/too-many-requests/.test(code)) {
          return fail('unavailable', 'Too many attempts. Please wait a few minutes and try again.');
        }
        return fail('unavailable', 'Sign-in is unavailable right now. Please try again.');
      }
    },
    async signOut() {
      const auth = await loadAuth();
      const { signOut } = await import('firebase/auth');
      await signOut(auth);
      setSession(null, null);
    },
    async getIdToken() {
      await loadAuth();
      return user ? user.getIdToken() : null;
    },
    subscribe(listener) {
      listeners.add(listener);
      void loadAuth();
      return () => listeners.delete(listener);
    },
  };
}
