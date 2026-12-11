import type { Firestore } from 'firebase-admin/firestore';
import {
  settingsFromContent,
  validateSettingsUpdate,
  type RegistrationSettingsUpdate,
} from '@/domain/admin/settings';
import { isActiveStatus } from '@/domain/registration/conflicts';
import { canTransition } from '@/domain/registration/status';
import { REGISTRATION_STATUS_LABELS, type RegistrationRecord } from '@/domain/registration/types';
import type { CompetitionId } from '@/domain/types';
import type { ServerConfig } from './env';
import { adminAuth } from './firebase';
import { httpError } from './http';
import { listRegistrations, liveContent, readLiveConfig, toRecord } from './store';

const MAX_REASON = 300;

export interface AdminIdentity {
  uid: string;
  displayName: string;
}

/**
 * Verifies the Firebase ID token and that it belongs to ADMIN_UID. Revoked
 * tokens are refused. Hiding admin screens in the browser is never relied on.
 */
export async function requireAdmin(request: Request, config: ServerConfig): Promise<AdminIdentity> {
  const header = request.headers.get('authorization') ?? '';
  const token = /^Bearer (.+)$/.exec(header)?.[1];
  if (!token) throw httpError('unauthorized', 'Please sign in.');
  try {
    const decoded = await adminAuth(config).verifyIdToken(token, true);
    if (decoded.uid !== config.adminUid) throw new Error('not admin');
    return { uid: decoded.uid, displayName: decoded.email ?? 'Organizer' };
  } catch {
    throw httpError('unauthorized', 'Your session is not authorized. Please sign in again.');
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
    tx.update(ref, { status: target, history: [...record.history, entry] });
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
  const registrations = await listRegistrations(db);
  const holds = (id: CompetitionId) =>
    registrations.filter((r) => r.competitionId === id && isActiveStatus(r.status)).length;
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
