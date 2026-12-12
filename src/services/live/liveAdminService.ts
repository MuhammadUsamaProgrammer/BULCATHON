import { eventContent } from '@/data/eventContent';
import type { RegistrationSettingsUpdate } from '@/domain/admin/settings';
import type { CouponSummary } from '@/domain/registration/coupons';
import type { RegistrationRecord } from '@/domain/registration/types';
import type { AdminService, HealthReport } from '../contracts/admin';
import { fail, ok, type Result } from '../contracts/result';
import { createDemoStore } from '../mock/demoStore';
import { createMockAdminService } from '../mock/mockAdminService';
import { apiJson, apiRequest } from './api';
import type { LiveAuthService } from './liveAuthService';
import type { LiveContentService } from './liveContentService';

const STALE_MS = 15_000;

/**
 * Organizer operations in live mode. Records come from the server (which
 * checks the organizer's token on every request); summaries, search and
 * exports reuse the same domain functions as the demo over that snapshot.
 * Decisions and settings are always written through the server.
 */
export function createLiveAdminService(
  auth: LiveAuthService,
  contentService: LiveContentService,
): AdminService & {
  getPaymentScreenshot(id: string): Promise<Result<Blob>>;
  getPitchFile(id: string, index: number): Promise<Result<Blob>>;
} {
  const store = createDemoStore({ content: eventContent });
  const local = createMockAdminService(store);
  let loadedAt = 0;

  const token = async () => auth.getIdToken();

  async function refresh(force = false): Promise<Result<true>> {
    if (!force && Date.now() - loadedAt < STALE_MS) return ok(true);
    const result = await apiRequest<RegistrationRecord[]>('/api/admin/registrations', {
      token: await token(),
    });
    if (!result.ok) return result;
    const content = await contentService.current();
    store.setState((state) => ({
      ...state,
      content,
      registrations: result.data,
      adminSession: {
        displayName: auth.getSession()?.displayName ?? 'Organizer',
        role: 'demo_organizer',
        isDemo: true,
      },
    }));
    loadedAt = Date.now();
    return ok(true);
  }

  const afterRefresh =
    <A extends unknown[], T>(run: (...args: A) => Promise<Result<T>>, force = false) =>
    async (...args: A): Promise<Result<T>> => {
      const loaded = await refresh(force);
      return loaded.ok ? run(...args) : loaded;
    };

  return {
    getDashboardSummary: afterRefresh(async () => {
      const summary = await local.getDashboardSummary();
      return summary.ok ? ok({ ...summary.data, simulatedEmails: 0, isDemo: false }) : summary;
    }),
    listRegistrations: afterRefresh((query) => local.listRegistrations(query)),
    getRegistration: afterRefresh((id: string) => local.getRegistration(id)),
    async verifyPayment(id, decision) {
      const result = await apiJson<RegistrationRecord>(
        `/api/admin/registrations/${encodeURIComponent(id)}/verify`,
        'POST',
        decision,
        await token(),
      );
      if (result.ok) {
        store.setState((state) => ({
          ...state,
          registrations: state.registrations.map((r) => (r.id === id ? result.data : r)),
        }));
        contentService.refresh();
      }
      return result;
    },
    exportRegistrations: afterRefresh((scope) => local.exportRegistrations(scope), true),
    async getRegistrationSettings() {
      return apiRequest<RegistrationSettingsUpdate>('/api/admin/settings', {
        token: await token(),
      });
    },
    async updateRegistrationSettings(update) {
      const result = await apiJson<RegistrationSettingsUpdate>(
        '/api/admin/settings',
        'PUT',
        update,
        await token(),
      );
      if (result.ok) contentService.refresh();
      return result;
    },
    async listCoupons() {
      return apiRequest<CouponSummary[]>('/api/admin/coupons', { token: await token() });
    },
    async saveCoupon(input, existingCode) {
      return apiJson<CouponSummary>(
        '/api/admin/coupons',
        'POST',
        { input, existingCode },
        await token(),
      );
    },
    async setCouponEnabled(code, enabled) {
      return apiJson<CouponSummary>(
        `/api/admin/coupons/${encodeURIComponent(code)}/enabled`,
        'POST',
        { enabled },
        await token(),
      );
    },
    async archiveCoupon(code) {
      return apiJson<CouponSummary>(
        `/api/admin/coupons/${encodeURIComponent(code)}/archive`,
        'POST',
        {},
        await token(),
      );
    },
    async deleteTestRegistrations() {
      const result = await apiRequest<{ deleted: number; filesNotDeleted: number }>(
        '/api/admin/test-registrations',
        { method: 'DELETE', token: await token() },
      );
      if (result.ok) {
        await refresh(true);
        contentService.refresh();
      }
      return result;
    },
    async checkHealth() {
      return apiRequest<HealthReport>('/api/admin/health', { token: await token() });
    },
    async getPaymentScreenshot(id) {
      try {
        const response = await fetch(
          `/api/admin/registrations/${encodeURIComponent(id)}/screenshot`,
          { headers: { Authorization: `Bearer ${(await token()) ?? ''}` } },
        );
        if (!response.ok) return fail('not_found', 'The payment screenshot could not be loaded.');
        return ok(await response.blob());
      } catch {
        return fail('unavailable', 'The payment screenshot could not be loaded. Try again.');
      }
    },
    async getPitchFile(id, index) {
      try {
        const response = await fetch(
          `/api/admin/registrations/${encodeURIComponent(id)}/files/${index}`,
          { headers: { Authorization: `Bearer ${(await token()) ?? ''}` } },
        );
        if (!response.ok) return fail('not_found', 'The file could not be loaded.');
        return ok(await response.blob());
      } catch {
        return fail('unavailable', 'The file could not be loaded. Try again.');
      }
    },
    subscribe: (listener) => store.subscribe(listener),
  };
}
