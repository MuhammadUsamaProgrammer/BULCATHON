import { quoteRegistration } from '@/domain/registration/fees';
import type { FileMeta, Quote, RegistrationRequest } from '@/domain/registration/types';
import type { RegistrationService, SubmissionReceipt } from '../contracts/registration';
import { fail, ok, type Result } from '../contracts/result';
import { apiJson, apiRequest } from './api';
import type { LiveAuthService } from './liveAuthService';
import type { LiveContentService } from './liveContentService';

/** Finished uploads per selected file, so a retried submission reuses them. */
const finishedUploads = new WeakMap<File, string>();

/**
 * Sends one Launchpad file to the API in chunks (each request stays under the
 * hosting limit); the server stores it privately in Google Drive.
 */
async function uploadFile(
  file: File,
  kind: 'pitchDeck' | 'productVisual',
  token: string | null,
): Promise<Result<string>> {
  const done = finishedUploads.get(file);
  if (done) return ok(done);
  const started = await apiJson<{ uploadId: string; chunkBytes: number }>(
    '/api/uploads',
    'POST',
    { kind, name: file.name, size: file.size },
    token,
  );
  if (!started.ok) return started;
  const { uploadId, chunkBytes } = started.data;
  for (let offset = 0; offset < file.size; offset += chunkBytes) {
    const chunk = await file.slice(offset, offset + chunkBytes).arrayBuffer();
    const sent = await apiRequest<{ received: number; complete: boolean }>(
      `/api/uploads/${uploadId}?offset=${offset}`,
      {
        method: 'PUT',
        headers: { 'Content-Type': 'application/octet-stream' },
        body: chunk,
        timeoutMs: 60_000,
      },
    );
    if (!sent.ok) return sent;
  }
  finishedUploads.set(file, uploadId);
  return ok(uploadId);
}

/** The request with the upload IDs of its Launchpad files filled in. */
async function withUploads(
  request: RegistrationRequest,
  deck: File | null | undefined,
  visuals: File[],
  token: string | null,
): Promise<Result<RegistrationRequest>> {
  if (!request.pitch) return ok(request);
  if (!deck) {
    return fail('validation', 'Some details need attention before you can submit.', {
      fieldErrors: { 'pitch.deck': 'Pitch deck is required.' },
    });
  }
  const deckId = await uploadFile(deck, 'pitchDeck', token);
  if (!deckId.ok) return deckId;
  const visualMetas: FileMeta[] = [];
  for (const [index, file] of visuals.entries()) {
    const id = await uploadFile(file, 'productVisual', token);
    if (!id.ok) return id;
    const meta = request.pitch.visuals[index];
    if (meta) visualMetas.push({ ...meta, uploadId: id.data });
  }
  return ok({
    ...request,
    pitch: { deck: { ...request.pitch.deck, uploadId: deckId.data }, visuals: visualMetas },
  });
}

/**
 * Live registration. Prices shown in the browser are previews; the server
 * prices every submission again and refuses a total that differs.
 */
export function createLiveRegistrationService(
  content: LiveContentService,
  auth: LiveAuthService,
): RegistrationService {
  return {
    async quoteRegistration(input) {
      const result = quoteRegistration(await content.current(), input);
      return result.ok ? ok(result.quote) : fail('policy_unresolved', result.message);
    },

    async previewCoupon(input) {
      // Priced and validated on the server; the result is a preview, re-checked on submission.
      return apiJson<Quote>('/api/coupons/preview', 'POST', input);
    },

    async checkConflicts(input) {
      const result = await apiJson<string[]>('/api/registrations/check', 'POST', input);
      // The server checks again on submission, so a failed pre-check never blocks.
      return result.ok ? result : ok([]);
    },

    async submitRegistration(request, idempotencyKey, files) {
      const screenshot = files?.screenshot;
      if (!screenshot) {
        return fail('validation', 'Some details need attention before you can submit.', {
          fieldErrors: { 'payment.screenshot': 'Payment screenshot is required.' },
        });
      }
      // The signed-in organizer's submissions are saved as test records.
      const token = auth.getSession() ? await auth.getIdToken() : null;
      const prepared = await withUploads(
        request,
        files.pitchDeck,
        request.pitch ? (files.productVisuals ?? []) : [],
        token,
      );
      if (!prepared.ok) return prepared;
      const form = new FormData();
      form.set('request', JSON.stringify(prepared.data));
      form.set('idempotencyKey', idempotencyKey);
      form.set('screenshot', screenshot, screenshot.name);
      const result = await apiRequest<SubmissionReceipt>('/api/registrations', {
        method: 'POST',
        body: form,
        token,
        timeoutMs: 60_000,
      });
      if (result.ok) content.refresh();
      return result;
    },
  };
}
