import type { Result } from './result';

export interface AdminSession {
  displayName: string;
  /**
   * `viewer`: read-only organizing-committee account. The role comes from the
   * server's answer to `/api/admin/session`; the server enforces it on every
   * request, so this only decides which controls are shown.
   */
  role: 'demo_organizer' | 'organizer' | 'viewer';
  /** `true` in Phase 1: the session is not real authentication. */
  isDemo: boolean;
}

/** Read-only viewers see no management controls. */
export function isReadOnly(session: AdminSession | null): boolean {
  return session?.role === 'viewer';
}

/**
 * Organizer sign-in. Phase 1 offers a clearly labelled demo session only;
 * Phase 2 replaces it with Firebase Authentication and server-side roles.
 * A frontend route guard is a convenience, never a security boundary.
 */
export interface AuthService {
  getSession(): AdminSession | null;
  signInDemo(): Promise<Result<AdminSession>>;
  /** Live mode: organizer email and password sign-in. */
  signIn?(email: string, password: string): Promise<Result<AdminSession>>;
  signOut(): Promise<void>;
  subscribe(listener: () => void): () => void;
}
