import { createHash } from 'node:crypto';
import type { Firestore, Transaction } from 'firebase-admin/firestore';
import { eventContent } from '@/data/eventContent';
import { applySettingsUpdate, type RegistrationSettingsUpdate } from '@/domain/admin/settings';
import { isActiveStatus } from '@/domain/registration/conflicts';
import { type Coupon, normalizeCouponCode } from '@/domain/registration/coupons';
import type { Quote, RegistrationRecord, RegistrationRequest } from '@/domain/registration/types';
import { couponState } from './coupons';
import { type PitchUploads, resolvePitch } from './uploads';
import type { EventContent } from '@/domain/types';
import { httpError } from './http';
import {
  buildRecord,
  evaluateSubmission,
  identityKeys,
  newRegistrationId,
  transactionKey,
} from './submission';

/**
 * Firestore layout (all access is server-side; security rules deny clients):
 * - `config/registration`  { liveEnabled, settings, updatedAt, updatedBy }
 * - `registrations/{id}`   RegistrationRecord + identityKeys, screenshotFileId
 * - `transactions/{hash}`  one per transaction ID ever submitted
 * - `locks/{hash}`         touched by every transaction for an identity or cap
 * - `idempotency/{key}`    { fingerprint, registrationId }
 * - `coupons/{CODE}`       discount codes managed in the admin area
 * - `uploads/{id}`         chunked Launchpad file uploads (see uploads.ts)
 */
export interface LiveConfig {
  liveEnabled: boolean;
  settings: RegistrationSettingsUpdate | null;
}

export const sha256 = (value: string) => createHash('sha256').update(value).digest('hex');

function couponLock(raw: string | null): string | null {
  const code = raw ? normalizeCouponCode(raw) : null;
  return code ? sha256(`coupon:${code}`) : null;
}

export async function readLiveConfig(db: Firestore, tx?: Transaction): Promise<LiveConfig> {
  const ref = db.doc('config/registration');
  const data = (tx ? await tx.get(ref) : await ref.get()).data() ?? {};
  return {
    liveEnabled: data.liveEnabled === true,
    settings: (data.settings as RegistrationSettingsUpdate | undefined) ?? null,
  };
}

/** Canonical content with the organizers' live settings applied. */
export function liveContent(config: LiveConfig, organizerTest = false): EventContent {
  const base = config.settings ? applySettingsUpdate(eventContent, config.settings) : eventContent;
  return {
    ...base,
    registration: {
      ...base.registration,
      // A verified organizer may submit test registrations while public
      // registration is still switched off.
      liveRegistrationEnabled: config.liveEnabled || organizerTest,
    },
  };
}

type StoredRegistration = RegistrationRecord & {
  identityKeys?: string[];
  screenshotFileId?: string;
  transactionKey?: string;
  /** Drive IDs of the pitch deck, then the product visuals, in `pitch` order. */
  pitchFileIds?: string[];
};

/** The record as the app sees it, without server-only fields. */
export function toRecord(data: StoredRegistration): RegistrationRecord {
  const {
    identityKeys: _keys,
    screenshotFileId: _file,
    transactionKey: _txn,
    pitchFileIds: _pitch,
    ...record
  } = data;
  return record;
}

export interface SubmissionResult {
  record: RegistrationRecord;
  /** `true` when an earlier attempt with the same key already saved it. */
  replayed: boolean;
}

interface Loaded {
  related: RegistrationRecord[];
  activeHolds: number;
  transactionUsed: boolean;
  coupons: Coupon[];
  couponRegistrations: { status: string; quote: Quote }[];
}

async function loadState(
  db: Firestore,
  request: RegistrationRequest,
  tx?: Transaction,
): Promise<Loaded> {
  const keys = identityKeys(request).slice(0, 30);
  const get = <T>(query: FirebaseFirestore.Query<T>) => (tx ? tx.get(query) : query.get());
  const related = keys.length
    ? (
        await get(db.collection('registrations').where('identityKeys', 'array-contains-any', keys))
      ).docs.map((doc) => toRecord(doc.data() as StoredRegistration))
    : [];
  let activeHolds = 0;
  if (request.mode === 'competition' && request.competitionId) {
    const snapshot = await get(
      db.collection('registrations').where('competitionId', '==', request.competitionId),
    );
    activeHolds = snapshot.docs.filter((doc) =>
      isActiveStatus((doc.data() as StoredRegistration).status),
    ).length;
  }
  const txnRef = db.doc(
    `transactions/${sha256(transactionKey(request.payment.sender.transactionId))}`,
  );
  const transactionUsed = (tx ? await tx.get(txnRef) : await txnRef.get()).exists;
  const couponData = await couponState(db, request.couponCode, tx);
  return { related, activeHolds, transactionUsed, ...couponData };
}

/** Finds an earlier submission with the same idempotency key. */
export async function findReplay(
  db: Firestore,
  idempotencyKey: string,
  fingerprint: string,
): Promise<RegistrationRecord | null> {
  const previous = (await db.doc(`idempotency/${idempotencyKey}`).get()).data();
  if (!previous) return null;
  if (previous.fingerprint !== fingerprint) {
    throw httpError(
      'conflict',
      'This submission was already used with different details. Please start again.',
    );
  }
  const record = await db.doc(`registrations/${previous.registrationId as string}`).get();
  return record.exists ? toRecord(record.data() as StoredRegistration) : null;
}

/** Checks without writing, so a doomed submission never uploads its screenshot. */
export async function precheckSubmission(
  db: Firestore,
  request: RegistrationRequest,
  now: Date,
  organizerTest = false,
  pitchUploads: PitchUploads | null = null,
): Promise<void> {
  const content = liveContent(await readLiveConfig(db), organizerTest);
  const { pitch } = await resolvePitch(db, pitchUploads);
  evaluateSubmission({ ...request, pitch }, { content, now, ...(await loadState(db, request)) });
}

/**
 * Saves a registration atomically: settings, capacity, duplicates, clashes,
 * transaction-ID reuse and idempotency are checked again inside one
 * Firestore transaction, so concurrent submissions cannot oversell a cap or
 * reuse a transaction ID. Lock documents make transactions touching the same
 * person or capped competition contend, so they run one after the other.
 */
export async function saveSubmission(
  db: Firestore,
  request: RegistrationRequest,
  options: {
    idempotencyKey: string;
    fingerprint: string;
    screenshotFileId: string;
    now: () => Date;
    /** Submitted by the verified organizer: saved as a deletable test record. */
    organizerTest?: boolean;
    /** Finished Launchpad uploads to claim for this registration. */
    pitchUploads?: PitchUploads | null;
  },
): Promise<SubmissionResult> {
  const keys = identityKeys(request);
  const lockIds = [
    ...keys.map((key) => sha256(key)),
    ...(request.competitionId ? [sha256(`cap:${request.competitionId}`)] : []),
    // Submissions using the same code run one after the other, so a usage
    // limit cannot be exceeded by concurrent registrations.
    ...(couponLock(request.couponCode) ? [couponLock(request.couponCode) as string] : []),
  ];
  const txnKey = transactionKey(request.payment.sender.transactionId);

  return db.runTransaction(async (tx) => {
    const idemRef = db.doc(`idempotency/${options.idempotencyKey}`);
    const idem = await tx.get(idemRef);
    if (idem.exists) {
      const data = idem.data() ?? {};
      if (data.fingerprint !== options.fingerprint) {
        throw httpError(
          'conflict',
          'This submission was already used with different details. Please start again.',
        );
      }
      const saved = await tx.get(db.doc(`registrations/${data.registrationId as string}`));
      if (saved.exists)
        return { record: toRecord(saved.data() as StoredRegistration), replayed: true };
    }
    const lockRefs = lockIds.map((id) => db.doc(`locks/${id}`));
    await tx.getAll(...lockRefs);
    const config = await readLiveConfig(db, tx);
    const loaded = await loadState(db, request, tx);
    // The pitch metadata comes from the server's upload records.
    const files = await resolvePitch(db, options.pitchUploads ?? null, tx);
    const claimed: RegistrationRequest = { ...request, pitch: files.pitch };
    const now = options.now();
    const quote = evaluateSubmission(claimed, {
      content: liveContent(config, options.organizerTest),
      now,
      ...loaded,
    });

    let id = newRegistrationId();
    while ((await tx.get(db.doc(`registrations/${id}`))).exists) id = newRegistrationId();
    const at = now.toISOString();
    const record = buildRecord(id, claimed, quote, at);
    if (options.organizerTest) record.isTest = true;

    tx.create(db.doc(`registrations/${id}`), {
      ...record,
      identityKeys: keys,
      transactionKey: txnKey,
      screenshotFileId: options.screenshotFileId,
      ...(files.fileIds.length ? { pitchFileIds: files.fileIds } : {}),
    });
    // Claimed: an upload can belong to one registration only.
    for (const uploadId of files.uploadIds) {
      tx.update(db.doc(`uploads/${uploadId}`), { registrationId: id });
    }
    tx.create(db.doc(`transactions/${sha256(txnKey)}`), { registrationId: id, at });
    tx.set(idemRef, { fingerprint: options.fingerprint, registrationId: id, at });
    for (const ref of lockRefs) tx.set(ref, { at });
    return { record, replayed: false };
  });
}

/**
 * Deletes every organizer test registration with its Drive files (payment
 * screenshot, pitch files), upload, transaction-ID and idempotency records. Real registrations are
 * never touched.
 */
export async function deleteTestRegistrations(
  db: Firestore,
  deleteFile: (fileId: string) => Promise<boolean>,
): Promise<{ deleted: number; filesNotDeleted: number }> {
  const tests = await db.collection('registrations').where('isTest', '==', true).get();
  let filesNotDeleted = 0;
  for (const doc of tests.docs) {
    const data = doc.data() as StoredRegistration;
    if (data.isTest !== true) continue;
    for (const fileId of [data.screenshotFileId, ...(data.pitchFileIds ?? [])]) {
      if (fileId && !(await deleteFile(fileId))) filesNotDeleted += 1;
    }
    const batch = db.batch();
    const uploads = await db.collection('uploads').where('registrationId', '==', doc.id).get();
    for (const entry of uploads.docs) batch.delete(entry.ref);
    if (data.transactionKey) batch.delete(db.doc(`transactions/${sha256(data.transactionKey)}`));
    const idem = await db.collection('idempotency').where('registrationId', '==', doc.id).get();
    for (const entry of idem.docs) batch.delete(entry.ref);
    batch.delete(doc.ref);
    await batch.commit();
  }
  return { deleted: tests.size, filesNotDeleted };
}

export async function listRegistrations(db: Firestore): Promise<RegistrationRecord[]> {
  const snapshot = await db.collection('registrations').get();
  return snapshot.docs
    .map((doc) => toRecord(doc.data() as StoredRegistration))
    .sort((a, b) => a.createdAt.localeCompare(b.createdAt));
}

/** Drive ID of a registration's pitch deck (index 0) or product visual (1–3). */
export async function pitchFileId(
  db: Firestore,
  id: string,
  index: number,
): Promise<{ fileId: string; name: string; type: string } | null> {
  const data = (await db.doc(`registrations/${id}`).get()).data() as StoredRegistration | undefined;
  const fileId = data?.pitchFileIds?.[index];
  const meta = index === 0 ? data?.pitch?.deck : data?.pitch?.visuals[index - 1];
  return fileId && meta ? { fileId, name: meta.name, type: meta.type } : null;
}

export async function screenshotFileId(db: Firestore, id: string): Promise<string | null> {
  const doc = await db.doc(`registrations/${id}`).get();
  return (
    ((doc.data() as StoredRegistration | undefined)?.screenshotFileId as string | undefined) ?? null
  );
}
