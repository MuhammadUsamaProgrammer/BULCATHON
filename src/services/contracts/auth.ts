import type { Result } from './result';

export interface AdminSession {
  displayName: string;
  role: 'demo_organizer' | 'organizer';
  /** `true` in Phase 1: the session is not real authentication. */
  isDemo: boolean;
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
