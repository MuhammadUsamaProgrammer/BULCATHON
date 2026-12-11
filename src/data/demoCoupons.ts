import type { Coupon } from '@/domain/registration/coupons';

/**
 * Synthetic test coupons for the demo only. They are added by the "Add
 * synthetic test coupons" demo control, never active by default, and are not
 * promotions: every code starts with DEMO. Real codes need organizer approval.
 */
const base = {
  formats: 'all' as const,
  tiers: ['bulc' as const, 'outsider' as const],
  components: 'both' as const,
  startsAt: null,
  endsAt: null,
  maxRedemptions: null,
  enabled: true,
  archived: false,
  createdAt: '2026-12-11T00:00:00Z',
  updatedAt: '2026-12-11T00:00:00Z',
  history: [{ action: 'created' as const, at: '2026-12-11T00:00:00Z', actor: 'Demo organizer' }],
};

export const DEMO_COUPONS: Coupon[] = [
  { ...base, code: 'DEMO-FIXED100', type: 'fixed', value: 100, note: 'Synthetic: Rs 100 off.' },
  { ...base, code: 'DEMO-10OFF', type: 'percentage', value: 10, note: 'Synthetic: 10% off.' },
  {
    ...base,
    code: 'DEMO-COMP10',
    type: 'percentage',
    value: 10,
    components: 'competition',
    note: 'Synthetic: 10% off the competition fee only.',
  },
  {
    ...base,
    code: 'DEMO-FULL',
    type: 'fixed',
    value: 5000,
    note: 'Synthetic: shows that a code can’t reduce a total to zero (D14).',
  },
  {
    ...base,
    code: 'DEMO-EXPIRED',
    type: 'fixed',
    value: 100,
    endsAt: '2026-12-01T00:00:00+05:00',
    note: 'Synthetic: expired.',
  },
  {
    ...base,
    code: 'DEMO-OFF',
    type: 'fixed',
    value: 100,
    enabled: false,
    note: 'Synthetic: disabled.',
  },
];
