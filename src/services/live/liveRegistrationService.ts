import { quoteRegistration } from '@/domain/registration/fees';
import type { Quote } from '@/domain/registration/types';
import type { RegistrationService, SubmissionReceipt } from '../contracts/registration';
import { fail, ok } from '../contracts/result';
import { apiJson, apiRequest } from './api';
import type { LiveAuthService } from './liveAuthService';
import type { LiveContentService } from './liveContentService';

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
      const form = new FormData();
      form.set('request', JSON.stringify(request));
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
