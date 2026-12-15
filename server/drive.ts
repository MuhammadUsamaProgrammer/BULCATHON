import type { Firestore } from 'firebase-admin/firestore';
import type { ServerConfig } from './env';

/**
 * Google Drive over REST with the organizers' OAuth refresh token and the
 * `drive.file` scope: the server can only see files and folders it created.
 * Files are never shared; nothing here creates permissions or links.
 */
const TOKEN_URL = 'https://oauth2.googleapis.com/token';
const API = 'https://www.googleapis.com/drive/v3';
const UPLOAD = 'https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id';

export type DriveFolder = 'screenshots' | 'submissions';

const FOLDER_NAMES: Record<DriveFolder, string> = {
  screenshots: 'BULCATHON 2026 - Payment screenshots (private)',
  submissions: 'BULCATHON 2026 - Competition submissions (private)',
};

export class DriveError extends Error {}

let cachedToken: { value: string; expiresAt: number } | null = null;

export async function driveAccessToken(config: ServerConfig): Promise<string> {
  if (cachedToken && cachedToken.expiresAt > Date.now() + 60_000) return cachedToken.value;
  const response = await fetch(TOKEN_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      client_id: config.googleClientId,
      client_secret: config.googleClientSecret,
      refresh_token: config.googleRefreshToken,
      grant_type: 'refresh_token',
    }),
  });
  if (!response.ok) {
    // Google's error body names the problem (e.g. invalid_grant) without secrets.
    const reason = ((await response.json().catch(() => ({}))) as { error?: string }).error;
    throw new DriveError(`Drive token refresh failed (${response.status} ${reason ?? ''})`.trim());
  }
  const body = (await response.json()) as { access_token: string; expires_in: number };
  cachedToken = { value: body.access_token, expiresAt: Date.now() + body.expires_in * 1000 };
  return body.access_token;
}

async function driveFetch(config: ServerConfig, url: string, init: RequestInit = {}) {
  const token = await driveAccessToken(config);
  const response = await fetch(url, {
    ...init,
    headers: { ...(init.headers ?? {}), Authorization: `Bearer ${token}` },
  });
  if (!response.ok && response.status !== 404) {
    throw new DriveError(`Drive request failed (${response.status})`);
  }
  return response;
}

const knownFolders = new Map<DriveFolder, string>();

/** The private folder's ID, creating it once and remembering it in Firestore. */
export async function driveFolderId(
  config: ServerConfig,
  db: Firestore,
  folder: DriveFolder,
): Promise<string> {
  const ref = db.doc('config/drive');
  // The folder IDs rarely change: remembered per server instance, so a
  // submission does not read `config/drive` every time. The Drive check below
  // still confirms the folder exists before it is used.
  const known =
    knownFolders.get(folder) ?? ((await ref.get()).data()?.[folder] as string | undefined);
  if (known) {
    const check = await driveFetch(config, `${API}/files/${known}?fields=id,trashed`);
    if (check.ok && !((await check.json()) as { trashed?: boolean }).trashed) {
      knownFolders.set(folder, known);
      return known;
    }
    knownFolders.delete(folder);
  }
  const response = await driveFetch(config, `${API}/files?fields=id`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      name: FOLDER_NAMES[folder],
      mimeType: 'application/vnd.google-apps.folder',
    }),
  });
  const { id } = (await response.json()) as { id: string };
  await ref.set({ [folder]: id }, { merge: true });
  knownFolders.set(folder, id);
  return id;
}

export async function uploadDriveFile(
  config: ServerConfig,
  folderId: string,
  name: string,
  mimeType: string,
  bytes: Uint8Array<ArrayBuffer>,
): Promise<string> {
  const boundary = `bulcathon-${crypto.randomUUID()}`;
  const metadata = JSON.stringify({ name, mimeType, parents: [folderId] });
  const encoder = new TextEncoder();
  const body = new Blob([
    encoder.encode(
      `--${boundary}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n${metadata}\r\n--${boundary}\r\nContent-Type: ${mimeType}\r\n\r\n`,
    ),
    bytes,
    encoder.encode(`\r\n--${boundary}--`),
  ]);
  const response = await driveFetch(config, UPLOAD, {
    method: 'POST',
    headers: { 'Content-Type': `multipart/related; boundary=${boundary}` },
    body,
  });
  if (!response.ok) throw new DriveError(`Drive upload failed (${response.status})`);
  return ((await response.json()) as { id: string }).id;
}

/** Best effort: removes a file whose registration was not saved. */
export async function deleteDriveFile(config: ServerConfig, fileId: string): Promise<boolean> {
  try {
    const response = await driveFetch(config, `${API}/files/${fileId}`, { method: 'DELETE' });
    return response.ok || response.status === 404;
  } catch {
    return false;
  }
}

export async function downloadDriveFile(
  config: ServerConfig,
  fileId: string,
): Promise<Response | null> {
  const response = await driveFetch(config, `${API}/files/${fileId}?alt=media`);
  return response.ok ? response : null;
}
