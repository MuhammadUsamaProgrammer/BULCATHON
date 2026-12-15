import type { Firestore } from 'firebase-admin/firestore';
import {
  settingsFromContent,
  validateSettingsUpdate,
  type RegistrationSettingsUpdate,
} from '@/domain/admin/settings';
import { canTransition } from '@/domain/registration/status';
import { REGISTRATION_STATUS_LABELS, type RegistrationRecord } from '@/domain/registration/types';
import type { CompetitionId } from '@/domain/types';
import type { ServerConfig } from './env';
import { adminAuth } from './firebase';
import { httpError } from './http';
import { countReads, countWrites } from './monitor';
import { countActiveHolds, liveContent, readLiveConfig, toRecord } from './store';

const MAX_REASON = 300;

/**
 * Organizer roles. The super admin is the ADMIN_UID account, unchanged. A
 * viewer is any other Firebase Auth account whose custom claim
 * `VIEWER_CLAIM` is `'viewer'`, set only by the super admin through
 * `/api/admin/viewers` (the Admin SDK). Roles are never read from anything
 * the browser sends.
 */
export type AdminRole = 'super_admin' | 'viewer';

/** Custom-claim key holding a viewer's role. */
export const VIEWER_CLAIM = 'bulcathonRole';

export interface AdminIdentity {
  uid: string;
  displayName: string;
  role: AdminRole;
}

/**
 * Verifies the Firebase ID token (revoked tokens and disabled accounts are
 * refused) and resolves the role. A viewer's claim is read from the account
 * as it is now, not from the token, so removing the role or disabling the
 * account takes effect on the very next request. Hiding admin screens in
 * the browser is never relied on.
 */
export async function requireOrganizer(
  request: Request,
  config: ServerConfig,
): Promise<AdminIdentity> {
  const header = request.headers.get('authorization') ?? '';
  const token = /^Bearer (.+)$/.exec(header)?.[1];
  if (!token) throw httpError('unauthorized', 'Please sign in.');
  try {
    const auth = adminAuth(config);
    const decoded = await auth.verifyIdToken(token, true);
    const displayName = decoded.email ?? 'Organizer';
    if (decoded.uid === config.adminUid) {
      return { uid: decoded.uid, displayName, role: 'super_admin' };
    }
    const user = await auth.getUser(decoded.uid);
    if (!user.disabled && user.customClaims?.[VIEWER_CLAIM] === 'viewer') {
      return { uid: decoded.uid, displayName, role: 'viewer' };
    }
    throw new Error('no organizer role');
  } catch {
    throw httpError('unauthorized', 'Your session is not authorized. Please sign in again.');
  }
}

/** The super admin only; viewers get 403, everyone else 401. */
export async function requireAdmin(request: Request, config: ServerConfig): Promise<AdminIdentity> {
  const identity = await requireOrganizer(request, config);
  assertSuperAdmin(identity);
  return identity;
}

export function assertSuperAdmin(identity: AdminIdentity): void {
  if (identity.role !== 'super_admin') {
    throw httpError('forbidden', 'Read-only access: this action needs the super admin.');
  }
}

export async function verifyPayment(
  db: Firestore,
  id: string,
  body: { decision?: unknown; reason?: unknown },
  admin: AdminIdentity,
  now: Date,
): Promise<RegistrationRecord> {
  const decision = body.decision;
  if (decision !== 'approve' && decision !== 'reject') {
    throw httpError('validation', 'Choose approve or reject.');
  }
  let note: string | null = null;
  if (decision === 'reject') {
    note = typeof body.reason === 'string' ? body.reason.trim() : '';
    if (!note || note.length > MAX_REASON) {
      const message = note
        ? `Keep the reason under ${MAX_REASON} characters.`
        : 'Enter a reason for the participant and other organizers.';
      throw httpError('validation', note ? message : 'A reason is required to reject a payment.', {
        fieldErrors: { reason: message },
      });
    }
  }
  const target = decision === 'approve' ? 'confirmed' : 'rejected';
  const ref = db.doc(`registrations/${id}`);
  return db.runTransaction(async (tx) => {
    const snapshot = await tx.get(ref);
    countReads(1);
    if (!snapshot.exists) throw httpError('not_found', 'Registration not found.');
    const record = toRecord(snapshot.data() as RegistrationRecord);
    if (!canTransition(record.status, target)) {
      throw httpError(
        'conflict',
        `This registration is already ${REGISTRATION_STATUS_LABELS[record.status].toLowerCase()}; it can no longer be changed here.`,
      );
    }
    const entry = {
      status: target,
      at: now.toISOString(),
      actor: admin.displayName,
      note,
    } as const;
    // `updatedAt` lets organizer dashboards fetch only what changed since
    // their last refresh (see `listRegistrationChanges`).
    tx.update(ref, {
      status: target,
      history: [...record.history, entry],
      updatedAt: entry.at,
    });
    countWrites(1);
    return { ...record, status: target, history: [...record.history, entry] };
  });
}

export async function readSettings(db: Firestore): Promise<RegistrationSettingsUpdate> {
  return settingsFromContent(liveContent(await readLiveConfig(db)));
}

export async function updateSettings(
  db: Firestore,
  update: RegistrationSettingsUpdate,
  admin: AdminIdentity,
  now: Date,
): Promise<RegistrationSettingsUpdate> {
  if (!update || typeof update !== 'object' || typeof update.globalOpen !== 'boolean') {
    throw httpError('validation', 'Invalid settings.');
  }
  const content = liveContent(await readLiveConfig(db));
  // Seat holds are needed only where a cap is being set: counted, not downloaded.
  const capped = content.competitions
    .map((c) => c.id)
    .filter((id) => {
      const cap = update.competitions?.[id]?.cap;
      return typeof cap === 'number' && Number.isInteger(cap) && cap >= 1;
    });
  const counted = new Map<CompetitionId, number>(
    await Promise.all(
      capped.map(async (id) => [id, await countActiveHolds(db, id)] as [CompetitionId, number]),
    ),
  );
  const holds = (id: CompetitionId) => counted.get(id) ?? 0;
  const errors = validateSettingsUpdate(content, update, holds);
  if (Object.keys(errors).length > 0) {
    throw httpError('validation', 'Some settings need attention.', { fieldErrors: errors });
  }
  const clean: RegistrationSettingsUpdate = {
    globalOpen: update.globalOpen,
    deadline: update.deadline ?? null,
    competitions: Object.fromEntries(
      content.competitions.map((competition) => {
        const value = update.competitions?.[competition.id];
        return [
          competition.id,
          {
            registrationOpen: value?.registrationOpen ?? competition.registrationOpen,
            cap: value === undefined ? competition.capacity.cap : value.cap,
            deadline: value?.deadline ?? null,
          },
        ];
      }),
    ),
  };
  // liveEnabled is never changed here: opening real registration is a
  // separate, deliberate switch in the Firebase console.
  await db
    .doc('config/registration')
    .set({ settings: clean, updatedAt: now.toISOString(), updatedBy: admin.uid }, { merge: true });
  return readSettings(db);
}
