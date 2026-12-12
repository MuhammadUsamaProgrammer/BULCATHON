import type { Firestore, Transaction } from 'firebase-admin/firestore';
import { eventContent } from '@/data/eventContent';
import type { FileMeta, PitchFiles } from '@/domain/registration/types';
import { driveAccessToken, driveFolderId } from './drive';
import type { ServerConfig } from './env';
import { sniffImageType } from './files';
import { httpError } from './http';

/**
 * Launchpad Live files (pitch deck, product visuals) bigger than Vercel's
 * 4.5 MB request limit. The browser sends a file to this API in 3 MiB chunks;
 * the server forwards each chunk into a Google Drive resumable upload in the
 * private submissions folder. The Drive session URL and all credentials stay
 * on the server (`uploads/{id}` in Firestore). A registration then claims its
 * finished uploads inside the submission transaction.
 */
export type UploadKind = 'pitchDeck' | 'productVisual';

/** 12 × 256 KiB: Drive needs chunks in multiples of 256 KiB; well under 4.5 MB. */
export const CHUNK_BYTES = 3 * 1024 * 1024;

export interface UploadRecord {
  kind: UploadKind;
  name: string;
  size: number;
  type: string;
  sessionUri: string;
  received: number;
  fileId: string | null;
  registrationId: string | null;
  createdAt: string;
}

const RULES = {
  pitchDeck: eventContent.registration.uploads.pitchDeck,
  productVisual: eventContent.registration.uploads.productVisuals,
};

const UPLOAD_ID = /^[0-9a-f-]{36}$/;

function extensionOf(name: string): string {
  const match = /\.[a-z0-9]+$/i.exec(name);
  return match ? match[0].toLowerCase() : '';
}

/** The stored type follows the extension (browsers often report none for slides). */
const TYPE_BY_EXTENSION: Record<string, string> = {
  '.pdf': 'application/pdf',
  '.ppt': 'application/vnd.ms-powerpoint',
  '.pptx': 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.webp': 'image/webp',
};

/** True when the first bytes match the declared type (never trust the name). */
export function signatureMatches(type: string, head: Uint8Array): boolean {
  const starts = (...bytes: number[]) => bytes.every((value, index) => head[index] === value);
  switch (type) {
    case 'application/pdf':
      return starts(0x25, 0x50, 0x44, 0x46); // %PDF
    case 'application/vnd.ms-powerpoint':
      return starts(0xd0, 0xcf, 0x11, 0xe0, 0xa1, 0xb1, 0x1a, 0xe1); // OLE2
    case 'application/vnd.openxmlformats-officedocument.presentationml.presentation':
      return starts(0x50, 0x4b, 0x03, 0x04); // ZIP
    default:
      return sniffImageType(head) === type;
  }
}

export async function startUpload(
  config: ServerConfig,
  db: Firestore,
  body: { kind?: unknown; name?: unknown; size?: unknown },
  now: Date,
): Promise<{ uploadId: string; chunkBytes: number }> {
  const kind = body.kind === 'pitchDeck' || body.kind === 'productVisual' ? body.kind : null;
  const name = typeof body.name === 'string' ? body.name.slice(0, 120) : '';
  const size = typeof body.size === 'number' ? body.size : 0;
  if (!kind) throw httpError('validation', 'Unknown upload.');
  const rule = RULES[kind];
  const label = kind === 'pitchDeck' ? 'Pitch deck' : 'Product visual';
  const type = TYPE_BY_EXTENSION[extensionOf(name)] ?? '';
  if (
    !rule.allowedMimeTypes.includes(type) ||
    !rule.allowedExtensions.includes(extensionOf(name))
  ) {
    throw httpError('validation', `${label} must be ${rule.label}.`);
  }
  if (!Number.isInteger(size) || size < 1 || size > rule.maxFileBytes) {
    throw httpError(
      'validation',
      `${label} must be ${Math.round(rule.maxFileBytes / 1024 / 1024)} MB or smaller.`,
    );
  }
  const uploadId = crypto.randomUUID();
  const folder = await driveFolderId(config, db, 'submissions');
  const token = await driveAccessToken(config);
  const response = await fetch(
    'https://www.googleapis.com/upload/drive/v3/files?uploadType=resumable&fields=id',
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json; charset=UTF-8',
        'X-Upload-Content-Type': type,
        'X-Upload-Content-Length': String(size),
      },
      body: JSON.stringify({
        name: `pending-${uploadId}${extensionOf(name)}`,
        mimeType: type,
        parents: [folder],
      }),
    },
  );
  const sessionUri = response.headers.get('location');
  if (!response.ok || !sessionUri) {
    throw httpError('unavailable', 'The file upload could not be started. Please try again.');
  }
  const record: UploadRecord = {
    kind,
    name,
    size,
    type,
    sessionUri,
    received: 0,
    fileId: null,
    registrationId: null,
    createdAt: now.toISOString(),
  };
  await db.doc(`uploads/${uploadId}`).set(record);
  return { uploadId, chunkBytes: CHUNK_BYTES };
}

export async function putChunk(
  db: Firestore,
  uploadId: string,
  offset: number,
  bytes: Uint8Array<ArrayBuffer>,
): Promise<{ received: number; complete: boolean }> {
  if (!UPLOAD_ID.test(uploadId)) throw httpError('not_found', 'Upload not found.');
  const ref = db.doc(`uploads/${uploadId}`);
  const record = (await ref.get()).data() as UploadRecord | undefined;
  if (!record || record.registrationId) throw httpError('not_found', 'Upload not found.');
  if (record.fileId) return { received: record.size, complete: true };
  const end = offset + bytes.length;
  const last = end === record.size;
  if (
    offset !== record.received ||
    bytes.length === 0 ||
    bytes.length > CHUNK_BYTES ||
    end > record.size ||
    (!last && bytes.length % (256 * 1024) !== 0)
  ) {
    throw httpError('conflict', 'The upload got out of step. Please try again.');
  }
  if (offset === 0 && !signatureMatches(record.type, bytes.subarray(0, 16))) {
    await ref.delete();
    throw httpError(
      'validation',
      'This file’s contents do not match its type. Please choose the original file.',
    );
  }
  const response = await fetch(record.sessionUri, {
    method: 'PUT',
    headers: {
      'Content-Range': `bytes ${offset}-${end - 1}/${record.size}`,
    },
    body: bytes,
  });
  if (response.status === 308 && !last) {
    await ref.update({ received: end });
    return { received: end, complete: false };
  }
  if ((response.status === 200 || response.status === 201) && last) {
    const { id } = (await response.json()) as { id: string };
    await ref.update({ received: end, fileId: id });
    return { received: end, complete: true };
  }
  throw httpError('unavailable', 'Part of the file could not be uploaded. Please try again.');
}

/** Finished, unclaimed uploads for a registration, read inside its transaction. */
export async function readUploads(
  db: Firestore,
  ids: string[],
  tx?: Transaction,
): Promise<Record<string, UploadRecord>> {
  const out: Record<string, UploadRecord> = {};
  for (const id of ids) {
    if (!UPLOAD_ID.test(id)) continue;
    const ref = db.doc(`uploads/${id}`);
    const doc = tx ? await tx.get(ref) : await ref.get();
    if (doc.exists) out[id] = doc.data() as UploadRecord;
  }
  return out;
}

export function uploadMeta(record: UploadRecord): FileMeta {
  return { name: record.name, size: record.size, type: record.type };
}

/** Upload IDs a submission names for its pitch deck and product visuals. */
export interface PitchUploads {
  deck: string;
  visuals: string[];
}

export interface ResolvedPitch {
  /** Metadata from the server's own upload records, never the browser's. */
  pitch: PitchFiles | null;
  uploadIds: string[];
  fileIds: string[];
}

const UPLOAD_MISSING =
  'Your pitch files were not fully uploaded or were already used. Please choose them again and resubmit.';

/**
 * Checks that every named upload finished, belongs to the right field and is
 * not already claimed by another registration. Call inside the submission
 * transaction for the final check.
 */
export async function resolvePitch(
  db: Firestore,
  uploads: PitchUploads | null,
  tx?: Transaction,
): Promise<ResolvedPitch> {
  if (!uploads) return { pitch: null, uploadIds: [], fileIds: [] };
  const ids = [uploads.deck, ...uploads.visuals];
  if (new Set(ids).size !== ids.length) throw httpError('validation', UPLOAD_MISSING);
  const records = await readUploads(db, ids, tx);
  const claim = (id: string, kind: UploadKind): UploadRecord => {
    const record = records[id];
    if (!record || record.kind !== kind || !record.fileId || record.registrationId) {
      throw httpError('validation', UPLOAD_MISSING, {
        fieldErrors: { [kind === 'pitchDeck' ? 'pitch.deck' : 'pitch.visuals']: UPLOAD_MISSING },
      });
    }
    return record;
  };
  const deck = claim(uploads.deck, 'pitchDeck');
  const visuals = uploads.visuals.map((id) => claim(id, 'productVisual'));
  return {
    pitch: { deck: uploadMeta(deck), visuals: visuals.map(uploadMeta) },
    uploadIds: ids,
    fileIds: [deck, ...visuals].map((record) => record.fileId as string),
  };
}

/** Reads the upload IDs from a submitted request's `pitch`, if any. */
export function pitchUploadIds(raw: unknown): PitchUploads | null {
  const pitch = raw as { deck?: { uploadId?: unknown }; visuals?: unknown } | null | undefined;
  if (!pitch || typeof pitch !== 'object') return null;
  const id = (file: unknown) => {
    const value = (file as { uploadId?: unknown } | null)?.uploadId;
    return typeof value === 'string' && UPLOAD_ID.test(value) ? value : null;
  };
  const deck = id(pitch.deck);
  if (!deck) throw httpError('validation', UPLOAD_MISSING);
  const visuals = Array.isArray(pitch.visuals) ? pitch.visuals.slice(0, 4).map(id) : [];
  if (visuals.some((value) => value === null)) throw httpError('validation', UPLOAD_MISSING);
  return { deck, visuals: visuals as string[] };
}
