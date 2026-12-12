// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { exportDjNightGuestsCsv } from '@/domain/admin/export';
import { quoteRegistration } from '@/domain/registration/fees';
import {
  applyDjNightRules,
  djNightGuestList,
  memberTicketPurchases,
  quoteInputFor,
} from '@/domain/registration/djTickets';
import type { RegistrationRecord, RegistrationRequest } from '@/domain/registration/types';
import { HttpError } from './http';
import { liveContent } from './store';
import { buildRecord, evaluateSubmission } from './submission';
import { launchpadRequest } from './testRequests';

const content = liveContent({ liveEnabled: true, settings: null });
const base = {
  content,
  related: [] as RegistrationRecord[],
  activeHolds: 0,
  transactionUsed: false,
  now: new Date('2026-12-13T10:00:00Z'),
};

function errorOf(run: () => unknown) {
  try {
    run();
  } catch (error) {
    if (error instanceof HttpError) return error.body;
    throw error;
  }
  return null;
}

/** What the server does with a submitted request before checking it. */
function asServer(request: RegistrationRequest): RegistrationRequest {
  return { ...request, team: applyDjNightRules(content, request, request.team) };
}

/** A team of four whose leader and members choose (or are given) tickets. */
function team(
  affiliation: 'bulc' | 'outsider',
  leaderTicket: boolean,
  memberTickets: boolean[],
  transactionId = 'TEST-TXN-DJ-1',
  emailPrefix = 'lead',
): RegistrationRequest {
  const request = launchpadRequest(content, {
    affiliation,
    members: memberTickets.length,
    transactionId,
    email: `${emailPrefix}@example.com`,
    phone: `0300 77777${emailPrefix.length.toString().padStart(2, '0')}`,
  });
  const withChoices: RegistrationRequest = {
    ...request,
    socialAddOn: leaderTicket,
    team: request.team && {
      ...request.team,
      members: request.team.members.map((member, i) => ({
        ...member,
        djNight: memberTickets[i],
      })),
    },
  };
  const quoted = quoteRegistration(content, quoteInputFor(content, asServer(withChoices)));
  if (!quoted.ok) throw new Error(quoted.message);
  return {
    ...withChoices,
    acknowledgedQuote: { total: quoted.quote.total, configVersion: quoted.quote.configVersion },
  };
}

function confirmed(id: string, request: RegistrationRequest, createdAt: string) {
  const server = asServer(request);
  const record = buildRecord(id, server, evaluateSubmission(server, base), createdAt);
  return { ...record, status: 'confirmed' as const };
}

describe('DJ Night for teams (final rules, 12 Dec 2026)', () => {
  it('Bahria team of 4 with 2 selected: Rs 1,000 + 2 × Rs 500 = Rs 2,000', () => {
    const request = asServer(team('bulc', true, [false, true, false]));
    const quote = evaluateSubmission(request, base);
    expect(quote.total).toBe(2000);
    expect(quote.socialEntitlement).toBe('addon');
    expect(quote.lines.map((line) => [line.label, line.amount])).toContainEqual([
      'DJ Night tickets (2 × Rs 500)',
      1000,
    ]);
  });

  it('Bahria team with nobody selected pays only the team fee', () => {
    const quote = evaluateSubmission(asServer(team('bulc', false, [false, false, false])), base);
    expect([quote.total, quote.socialEntitlement]).toEqual([1000, 'none']);
  });

  it('Bahria team: any combination, including teammates without the leader', () => {
    const quote = evaluateSubmission(asServer(team('bulc', false, [true, true, true])), base);
    expect([quote.total, quote.socialEntitlement]).toEqual([2500, 'none']);
  });

  it('External team of 4: Rs 2,500 with a pass for every member, no add-on charge', () => {
    const request = asServer(team('outsider', false, [false, false, false]));
    expect(request.team?.members.map((member) => member.djNight)).toEqual([true, true, true]);
    expect(memberTicketPurchases(content, request)).toEqual([false, false, false]);
    const quote = evaluateSubmission(request, base);
    expect([quote.total, quote.socialEntitlement]).toEqual([2500, 'included']);
  });

  it('prices forged teammate selections on the server and refuses a browser total that skips them', () => {
    const honest = team('bulc', false, [false, false, false]);
    const forged: RegistrationRequest = {
      ...honest,
      team: honest.team && {
        ...honest.team,
        members: honest.team.members.map((member) => ({ ...member, djNight: true })),
      },
    };
    expect(errorOf(() => evaluateSubmission(asServer(forged), base))?.code).toBe('quote_changed');
  });

  it('ignores teammate selections on an external team: never charged twice', () => {
    const request = asServer(team('outsider', false, [true, true, true]));
    expect(evaluateSubmission(request, base).total).toBe(2500);
  });

  it('refuses a paid ticket for a teammate who already holds one', () => {
    const held = confirmed(
      'BULC-AAAAAAAA',
      team('outsider', false, [false, false, false], 'TXN-HELD', 'held'),
      '2026-12-12T00:00:00Z',
    );
    // Member 2 of the held registration joins a Bahria team that selects them.
    const request = team('bulc', false, [true, false, false], 'TXN-NEW', 'other');
    const error = errorOf(() =>
      evaluateSubmission(asServer(request), { ...base, related: [held] }),
    );
    expect(error?.code).toBe('duplicate');
  });

  it('does not block a competition entry for someone who already holds a ticket', () => {
    // Member 2 bought a standalone DJ Night ticket earlier.
    const leader = launchpadRequest(content, { transactionId: 'TXN-DJ-ONLY' });
    const standalone = buildRecord(
      'BULC-AAAAAAAA',
      {
        ...leader,
        mode: 'social_only',
        competitionId: null,
        team: null,
        participant: {
          ...leader.participant,
          fullName: 'Member 2',
          email: 'member2@example.com',
          phone: '0300 2222202',
        },
      },
      {
        ...evaluateSubmission(asServer(team('bulc', false, [false])), base),
        socialEntitlement: 'standalone',
      },
      '2026-12-12T00:00:00Z',
    );
    const related = [{ ...standalone, status: 'confirmed' as const }];
    // A Bahria team that leaves them unselected registers normally…
    const unselected = team('bulc', false, [false, false, false], 'TXN-NEW', 'other');
    expect(evaluateSubmission(asServer(unselected), { ...base, related }).total).toBe(1000);
    // …and so does an external team, whose included pass is not a second charge.
    const external = team('outsider', false, [false, false, false], 'TXN-EXT', 'ext');
    expect(evaluateSubmission(asServer(external), { ...base, related }).total).toBe(2500);
  });

  it('lists each verified guest once, excluding pending and rejected registrations', () => {
    const external = confirmed(
      'BULC-AAAAAAAA',
      team('outsider', false, [false, false, false], 'TXN-1', 'ext'),
      '2026-12-12T01:00:00Z',
    );
    const bahria = confirmed(
      'BULC-BBBBBBBB',
      team('bulc', true, [false, true, false], 'TXN-2', 'bahria'),
      '2026-12-12T02:00:00Z',
    );
    const pending = { ...bahria, id: 'BULC-CCCCCCCC', status: 'pending_verification' as const };
    const rejected = { ...external, id: 'BULC-DDDDDDDD', status: 'rejected' as const };
    const guests = djNightGuestList([bahria, external, pending, rejected]);
    // External: leader + 3 members. Bahria: leader + Member 3. Member 3 is in
    // both teams (same synthetic contact) and is listed once.
    expect(guests.map((guest) => [guest.name, guest.ticket])).toEqual([
      [external.participant.fullName, 'included'],
      ['Member 2', 'included'],
      ['Member 3', 'included'],
      ['Member 4', 'included'],
      [bahria.participant.fullName, 'addon'],
    ]);
    const { csv, rowCount } = exportDjNightGuestsCsv([bahria, external, pending, rejected]);
    expect(rowCount).toBe(5);
    expect(csv.split('\n')[0]).toContain('Name');
  });
});
