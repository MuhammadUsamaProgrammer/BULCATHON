import { quoteRegistration } from '@/domain/registration/fees';
import type { RegistrationRequest } from '@/domain/registration/types';
import type { EventContent } from '@/domain/types';
import { participant } from '@/tests/registrationFactory';

/** A valid synthetic CTF entry (individual, BULC) priced from `content`. */
export function ctfRequest(
  content: EventContent,
  overrides: { email?: string; phone?: string; transactionId?: string } = {},
): RegistrationRequest {
  const quoted = quoteRegistration(content, {
    mode: 'competition',
    affiliation: 'bulc',
    competitionId: 'ctf',
    socialAddOn: false,
  });
  if (!quoted.ok) throw new Error(quoted.message);
  return {
    mode: 'competition',
    affiliation: 'bulc',
    competitionId: 'ctf',
    participant: participant({
      email: overrides.email ?? 'synthetic.one@example.com',
      phone: overrides.phone ?? '0300 1234567',
    }),
    team: null,
    pitch: null,
    extras: {},
    socialAddOn: false,
    payment: {
      sender: {
        senderName: 'Synthetic Sender',
        transactionId: overrides.transactionId ?? 'TEST-TXN-0001',
        paidAmount: String(quoted.quote.total),
      },
      screenshot: { name: 'proof.png', size: 100, type: 'image/png' },
    },
    couponCode: null,
    acknowledgedQuote: { total: quoted.quote.total, configVersion: quoted.quote.configVersion },
  };
}

/** Smallest valid PNG signature plus padding. */
export const PNG_BYTES: Uint8Array<ArrayBuffer> = new Uint8Array([
  0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0,
]);
