import { createHash } from 'node:crypto';
import type { Firestore, Transaction } from 'firebase-admin/firestore';
import { eventContent } from '@/data/eventContent';
import { applySettingsUpdate, type RegistrationSettingsUpdate } from '@/domain/admin/settings';
import { isActiveStatus } from '@/domain/registration/conflicts';
import { type Coupon, normalizeCouponCode } from '@/domain/registration/coupons';
import type { Quote, RegistrationRecord, RegistrationRequest } from '@/domain/registration/types';
import { couponState } from './coupons';
import type { EventContent } from '@/domain/types';
import { httpError } from './http';
import { countAggregation, countQuery, countReads, countWrites } from './monitor';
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
  countReads(1);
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
  updatedAt?: string;
};

/** The record as the app sees it, without server-only fields. */
export function toRecord(data: StoredRegistration): RegistrationRecord {
  const {
    identityKeys: _keys,
    screenshotFileId: _file,
    transactionKey: _txn,
    updatedAt: _updated,
    ...record
  } = data;
  return record;
}

export interface SubmissionResult {
  record: RegistrationRecord;
  /** `true` when an earlier attempt with the same key already saved it. */
  replayed: boolean;
}

/** Statuses that hold a seat (see `isActiveStatus`). */
const ACTIVE_STATUSES = ['pending_verification', 'confirmed'] as const;

/**
 * Entries holding a seat in a competition (pending + confirmed), counted with
 * count() aggregations instead of downloading every registration: about one
 * read per 1,000 matching index entries rather than one read per document.
 * Each count uses equality filters only, which Firestore serves by merging
 * the automatic single-field indexes (no composite index needed). Should the
 * aggregation still be refused (FAILED_PRECONDITION), it falls back to the
 * previous full query, so availability and capacity checks never fail on it.
 */
export async function countActiveHolds(
  db: Firestore,
  competitionId: string,
  tx?: Transaction,
): Promise<number> {
  const byCompetition = db.collection('registrations').where('competitionId', '==', competitionId);
  try {
    const counts = await Promise.all(
      ACTIVE_STATUSES.map(async (status) => {
        const aggregate = byCompetition.where('status', '==', status).count();
        const snapshot = tx ? await tx.get(aggregate) : await aggregate.get();
        const count = snapshot.data().count;
        countAggregation(count);
        return count;
      }),
    );
    return counts.reduce((sum, count) => sum + count, 0);
  } catch (error) {
    if ((error as { code?: unknown }).code !== 9) throw error;
    console.error('count aggregation refused; falling back to a full query');
    const snapshot = tx ? await tx.get(byCompetition) : await byCompetition.get();
    countQuery(snapshot.size);
    return snapshot.docs.filter((doc) => isActiveStatus(doc.get('status') as never)).length;
  }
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
  content: EventContent,
  tx?: Transaction,
): Promise<Loaded> {
  const capped =
    (content.competitions.find((c) => c.id === request.competitionId)?.capacity.cap ?? null) !==
    null;
  const keys = identityKeys(request).slice(0, 30);
  const get = <T>(query: FirebaseFirestore.Query<T>) => (tx ? tx.get(query) : query.get());
  let related: RegistrationRecord[] = [];
  if (keys.length) {
    const snapshot = await get(
      db.collection('registrations').where('identityKeys', 'array-contains-any', keys),
    );
    countQuery(snapshot.size);
    related = snapshot.docs.map((doc) => toRecord(doc.data() as StoredRegistration));
  }
  // Only a capped competition needs its holds; an uncapped one never sells out.
  const activeHolds =
    request.mode === 'competition' && request.competitionId && capped
      ? await countActiveHolds(db, request.competitionId, tx)
      : 0;
  const txnRef = db.doc(
    `transactions/${sha256(transactionKey(request.payment.sender.transactionId))}`,
  );
  const transactionUsed = (tx ? await tx.get(txnRef) : await txnRef.get()).exists;
  countReads(1);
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
  countReads(1);
  if (!previous) return null;
  if (previous.fingerprint !== fingerprint) {
    throw httpError(
      'conflict',
      'This submission was already used with different details. Please start again.',
    );
  }
  const record = await db.doc(`registrations/${previous.registrationId as string}`).get();
  countReads(1);
  return record.exists ? toRecord(record.data() as StoredRegistration) : null;
}

/**
 * Checks without writing, so a doomed submission never uploads its
 * screenshot. Reuses the configuration this request already read; the
 * transaction in `saveSubmission` reads it again and decides.
 */
export async function precheckSubmission(
  db: Firestore,
  request: RegistrationRequest,
  now: Date,
  organizerTest = false,
  config?: LiveConfig,
): Promise<void> {
  const content = liveContent(config ?? (await readLiveConfig(db)), organizerTest);
  evaluateSubmission(request, { content, now, ...(await loadState(db, request, content)) });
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
    countReads(1);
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
    countReads(lockRefs.length);
    const config = await readLiveConfig(db, tx);
    const content = liveContent(config, options.organizerTest);
    const loaded = await loadState(db, request, content, tx);
    const now = options.now();
    const quote = evaluateSubmission(request, { content, now, ...loaded });

    let id = newRegistrationId();
    countReads(1);
    while ((await tx.get(db.doc(`registrations/${id}`))).exists) {
      id = newRegistrationId();
      countReads(1);
    }
    const at = now.toISOString();
    const record = buildRecord(id, request, quote, at);
    if (options.organizerTest) record.isTest = true;

    tx.create(db.doc(`registrations/${id}`), {
      ...record,
      identityKeys: keys,
      transactionKey: txnKey,
      screenshotFileId: options.screenshotFileId,
    });
    tx.create(db.doc(`transactions/${sha256(txnKey)}`), { registrationId: id, at });
    tx.set(idemRef, { fingerprint: options.fingerprint, registrationId: id, at });
    for (const ref of lockRefs) tx.set(ref, { at });
    countWrites(3 + lockRefs.length);
    return { record, replayed: false };
  });
}

/**
 * Deletes every organizer test registration with its Drive screenshot,
 * transaction-ID record and idempotency records. Real registrations are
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
    if (data.screenshotFileId && !(await deleteFile(data.screenshotFileId))) filesNotDeleted += 1;
    const batch = db.batch();
    if (data.transactionKey) batch.delete(db.doc(`transactions/${sha256(data.transactionKey)}`));
    const idem = await db.collection('idempotency').where('registrationId', '==', doc.id).get();
    for (const entry of idem.docs) batch.delete(entry.ref);
    batch.delete(doc.ref);
    await batch.commit();
  }
  return { deleted: tests.size, filesNotDeleted };
}

const byCreation = (a: RegistrationRecord, b: RegistrationRecord) =>
  a.createdAt.localeCompare(b.createdAt);

/** Every registration: one read per document. Used for a session's first load only. */
export async function listRegistrations(db: Firestore): Promise<RegistrationRecord[]> {
  const snapshot = await db.collection('registrations').get();
  countQuery(snapshot.size);
  return snapshot.docs.map((doc) => toRecord(doc.data() as StoredRegistration)).sort(byCreation);
}

/** ISO timestamps as the server writes them (`Date.toISOString()`). */
export const ISO_TIMESTAMP = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/;

/**
 * Registrations created or changed after `since`: the organizer dashboard's
 * refresh after its first full load. A registration is created with
 * `createdAt` and, from this release on, every status change writes
 * `updatedAt`, both from the server clock as fixed-width ISO strings, so
 * string order is time order. Both are single-field range queries on
 * automatic indexes. An empty result still bills one read per query.
 */
export async function listRegistrationChanges(
  db: Firestore,
  since: string,
): Promise<RegistrationRecord[]> {
  const registrations = db.collection('registrations');
  const [created, updated] = await Promise.all([
    registrations.where('createdAt', '>', since).get(),
    registrations.where('updatedAt', '>', since).get(),
  ]);
  countQuery(created.size);
  countQuery(updated.size);
  const byId = new Map<string, RegistrationRecord>();
  for (const doc of [...created.docs, ...updated.docs]) {
    byId.set(doc.id, toRecord(doc.data() as StoredRegistration));
  }
  return [...byId.values()].sort(byCreation);
}

/**
 * Confirmed registrations only: the DJ Night guest list admits verified
 * registrations alone, so pending and rejected ones are never read for it.
 */
export async function listConfirmedRegistrations(db: Firestore): Promise<RegistrationRecord[]> {
  const snapshot = await db.collection('registrations').where('status', '==', 'confirmed').get();
  countQuery(snapshot.size);
  return snapshot.docs.map((doc) => toRecord(doc.data() as StoredRegistration)).sort(byCreation);
}

/** Registrations that used a discount code: all coupon usage is derived from these. */
export async function listDiscountedRegistrations(db: Firestore): Promise<RegistrationRecord[]> {
  const snapshot = await db.collection('registrations').where('quote.discount.code', '>', '').get();
  countQuery(snapshot.size);
  return snapshot.docs.map((doc) => toRecord(doc.data() as StoredRegistration)).sort(byCreation);
}

export async function screenshotFileId(db: Firestore, id: string): Promise<string | null> {
  const doc = await db.doc(`registrations/${id}`).get();
  countReads(1);
  return (
    ((doc.data() as StoredRegistration | undefined)?.screenshotFileId as string | undefined) ?? null
  );
}
