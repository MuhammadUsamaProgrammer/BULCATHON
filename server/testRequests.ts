import { quoteRegistration } from '@/domain/registration/fees';
import type { RegistrationRequest } from '@/domain/registration/types';
import type { EventContent } from '@/domain/types';
import { member, participant } from '@/tests/registrationFactory';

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
      },
      screenshot: { name: 'proof.png', size: 100, type: 'image/png' },
    },
    couponCode: null,
    acknowledgedQuote: { total: quoted.quote.total, configVersion: quoted.quote.configVersion },
  };
}

/**
 * A valid synthetic Launchpad Live entry (no pitch deck at registration): a
 * team of `members + 1` led by a BULC or external student. Teammates carry
 * the leader's university and tier, as the server derives them.
 */
export function launchpadRequest(
  content: EventContent,
  overrides: {
    email?: string;
    phone?: string;
    transactionId?: string;
    affiliation?: 'bulc' | 'outsider';
    members?: number;
  } = {},
): RegistrationRequest {
  const affiliation = overrides.affiliation ?? 'bulc';
  const quoted = quoteRegistration(content, {
    mode: 'competition',
    affiliation,
    competitionId: 'launchpad-live',
    socialAddOn: false,
  });
  if (!quoted.ok) throw new Error(quoted.message);
  const base = ctfRequest(content, overrides);
  const outsider = affiliation === 'outsider';
  const leader = outsider
    ? {
        ...base.participant,
        university: 'Synthetic University',
        enrollmentNumber: '',
        cnic: '3520212345670',
      }
    : base.participant;
  return {
    ...base,
    affiliation,
    competitionId: 'launchpad-live',
    participant: leader,
    team: {
      teamName: 'Synthetic Founders',
      members: Array.from({ length: overrides.members ?? 0 }, (_, i) => ({
        ...member(i + 2),
        university: leader.university,
        affiliation,
        inGameId: '',
        cnic: outsider ? `352021234567${i + 1}` : '',
      })),
      captainInGameId: '',
      startupName: 'Synthetic Startup',
      startupDescription: 'A synthetic startup idea used only for automated tests.',
      prototypeLink: '',
    },
    pitch: null,
    acknowledgedQuote: { total: quoted.quote.total, configVersion: quoted.quote.configVersion },
  };
}

/** Smallest valid PNG signature plus padding. */
export const PNG_BYTES: Uint8Array<ArrayBuffer> = new Uint8Array([
  0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0,
]);
