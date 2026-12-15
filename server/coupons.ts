import type { Firestore, Transaction } from 'firebase-admin/firestore';
import { type Coupon, normalizeCouponCode } from '@/domain/registration/coupons';
import type { Quote } from '@/domain/registration/types';
import type { Result } from '@/services/contracts/result';
import type { AdminService } from '@/services/contracts/admin';
import { createDemoStore } from '@/services/mock/demoStore';
import { createMockAdminService } from '@/services/mock/mockAdminService';
import type { AdminIdentity } from './admin';
import { HttpError } from './http';
import { countQuery, countReads, countWrites } from './monitor';
import { listDiscountedRegistrations, liveContent, readLiveConfig } from './store';

/**
 * Discount codes in Firestore (`coupons/{CODE}`). Admin changes reuse the
 * same coupon rules as the demo (validation, immutable code, archive-only,
 * limits not below current uses, change history) and are then saved. Usage
 * is always derived from registrations: pending and confirmed hold a use,
 * rejected and deleted test registrations release it.
 */
export async function loadCoupons(db: Firestore): Promise<Coupon[]> {
  const snapshot = await db.collection('coupons').get();
  countQuery(snapshot.size);
  return snapshot.docs.map((doc) => doc.data() as Coupon);
}

/** The coupon and the registrations using it, read inside a transaction when given. */
export async function couponState(
  db: Firestore,
  rawCode: string | null,
  tx?: Transaction,
): Promise<{ coupons: Coupon[]; couponRegistrations: { status: string; quote: Quote }[] }> {
  const code = rawCode ? normalizeCouponCode(rawCode) : null;
  if (!code) return { coupons: [], couponRegistrations: [] };
  const ref = db.doc(`coupons/${code}`);
  const query = db.collection('registrations').where('quote.discount.code', '==', code);
  const [doc, uses] = tx
    ? await Promise.all([tx.get(ref), tx.get(query)])
    : await Promise.all([ref.get(), query.get()]);
  countReads(1);
  countQuery(uses.size);
  return {
    coupons: doc.exists ? [doc.data() as Coupon] : [],
    couponRegistrations: uses.docs.map((d) => ({
      status: d.get('status') as string,
      quote: d.get('quote') as Quote,
    })),
  };
}

/** Runs one coupon operation with the shared rules, then saves what changed. */
export async function couponOperation<T>(
  db: Firestore,
  admin: AdminIdentity,
  now: Date,
  run: (service: AdminService) => Promise<Result<T>>,
): Promise<T> {
  // Usage is derived only from registrations that carry a discount code, so
  // registrations without one are never read here.
  const [coupons, registrations, config] = await Promise.all([
    loadCoupons(db),
    listDiscountedRegistrations(db),
    readLiveConfig(db),
  ]);
  const store = createDemoStore({
    content: liveContent(config),
    coupons,
    registrations,
    now: () => now,
  });
  store.setState((state) => ({
    ...state,
    adminSession: { displayName: admin.displayName, role: 'demo_organizer', isDemo: true },
  }));
  const result = await run(createMockAdminService(store));
  if (!result.ok) throw new HttpError(result.error);
  const before = new Map(coupons.map((coupon) => [coupon.code, JSON.stringify(coupon)]));
  const batch = db.batch();
  let changed = 0;
  for (const coupon of store.getState().coupons) {
    if (before.get(coupon.code) === JSON.stringify(coupon)) continue;
    batch.set(db.doc(`coupons/${coupon.code}`), coupon);
    changed += 1;
  }
  if (changed) {
    await batch.commit();
    countWrites(changed);
  }
  return result.data;
}
