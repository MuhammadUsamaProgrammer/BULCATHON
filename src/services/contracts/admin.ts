import type {
  RegistrationPage,
  RegistrationQuery,
  StatusCounts,
} from '@/domain/admin/registrations';
import type { ExportScope } from '@/domain/admin/export';
import type { RegistrationSettingsUpdate } from '@/domain/admin/settings';
import type { CouponInput, CouponSummary } from '@/domain/registration/coupons';
import type { EmailEvent, RegistrationRecord } from '@/domain/registration/types';
import type { CompetitionId } from '@/domain/types';
import type { CompetitionAvailability } from './content';
import type { Result } from './result';

export interface CompetitionBreakdown {
  /** Competition ID, or `social` for standalone social tickets. */
  id: CompetitionId | 'social';
  label: string;
  counts: StatusCounts;
}

export interface DashboardSummary {
  counts: StatusCounts;
  breakdown: CompetitionBreakdown[];
  /** Availability for capped competitions (CTF). */
  capped: CompetitionAvailability[];
  simulatedEmails: number;
  isDemo: boolean;
}

export interface RegistrationDetail {
  record: RegistrationRecord;
  emailEvents: EmailEvent[];
}

export type VerificationDecision = { decision: 'approve' } | { decision: 'reject'; reason: string };

export interface HealthReport {
  checks: Record<string, string>;
  production: boolean;
  liveEnabled: boolean;
}

/** One admitted DJ Night guest (verified registrations only). */
export interface DjNightGuestRow {
  name: string;
  email: string;
  phone: string;
  /** Full for the super admin; masked by the server for read-only viewers. */
  cnic: string;
  role: 'registrant' | 'team member';
  ticket: 'included' | 'addon' | 'standalone';
  registrationId: string;
  competitionId: string | null;
}

/** A read-only viewer account, as the super admin sees it. */
export interface ViewerAccount {
  uid: string;
  email: string | null;
  disabled: boolean;
  lastSignIn: string | null;
}

export interface RegistrationExport {
  fileName: string;
  csv: string;
  rowCount: number;
}

/**
 * Organizer operations. Every method requires an organizer session.
 * Phase 1: in-memory mock with a demo session. Phase 2: authenticated,
 * role- and society-scoped server operations.
 */
export interface AdminService {
  getDashboardSummary(): Promise<Result<DashboardSummary>>;
  listRegistrations(query: RegistrationQuery): Promise<Result<RegistrationPage>>;
  getRegistration(id: string): Promise<Result<RegistrationDetail>>;
  /** Pending → Confirmed or Rejected. Repeat or invalid transitions are refused. */
  verifyPayment(id: string, decision: VerificationDecision): Promise<Result<RegistrationRecord>>;
  exportRegistrations(scope: ExportScope): Promise<Result<RegistrationExport>>;
  getRegistrationSettings(): Promise<Result<RegistrationSettingsUpdate>>;
  updateRegistrationSettings(
    update: RegistrationSettingsUpdate,
  ): Promise<Result<RegistrationSettingsUpdate>>;
  /** Every coupon, archived ones included, with usage derived from registrations. */
  listCoupons(): Promise<Result<CouponSummary[]>>;
  /**
   * Creates a coupon (`existingCode` null) or edits one. The code cannot change
   * after creation, archived coupons cannot be edited, and a usage limit cannot
   * drop below current uses. Saved registrations keep their own fee snapshot.
   */
  saveCoupon(input: CouponInput, existingCode: string | null): Promise<Result<CouponSummary>>;
  setCouponEnabled(code: string, enabled: boolean): Promise<Result<CouponSummary>>;
  /** Archives instead of deleting, so redeemed codes stay in history. */
  archiveCoupon(code: string): Promise<Result<CouponSummary>>;
  /** Notifies when registrations, coupons or settings change. */
  /** Live mode: whether Firestore and Google Drive are reachable with the production credentials. */
  checkHealth?(): Promise<Result<HealthReport>>;
  /** The DJ Night guest list on screen (masked for viewers by the server). */
  getDjNightGuests?(): Promise<Result<DjNightGuestRow[]>>;
  /** Live mode, super admin only: read-only viewer accounts. */
  listViewers?(): Promise<Result<ViewerAccount[]>>;
  grantViewer?(email: string): Promise<Result<ViewerAccount>>;
  revokeViewer?(uid: string): Promise<Result<{ uid: string }>>;
  /** Live mode: the payment screenshot, for authorized organizers only. */
  getPaymentScreenshot?(id: string): Promise<Result<Blob>>;
  /** Live mode: fetches registrations created or changed since the last load. */
  refresh?(): Promise<Result<true>>;
  /** Live mode: when the registrations were last refreshed, and whether a refresh is running. */
  getSyncState?(): { refreshedAt: number | null; refreshing: boolean };
  subscribeSync?(listener: () => void): () => void;
  subscribe(listener: () => void): () => void;
}
