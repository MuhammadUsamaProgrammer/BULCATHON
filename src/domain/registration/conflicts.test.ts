import { describe, expect, it } from 'vitest';
import { eventContent } from '@/data/eventContent';
import { member, participant, record, team } from '@/tests/registrationFactory';
import type { CompetitionId } from '../types';
import { describeConflict, findRegistrationConflicts } from './conflicts';
import { toIdentity } from './identity';
import { canTransition } from './status';

const you = (email: string, phone: string) => toIdentity('You', email, phone);

function candidate(
  competitionId: CompetitionId | null,
  people = [you('participant@example.com', '0300 1111111')],
  mode: 'competition' | 'social_only' = 'competition',
  buysSocialTicket = false,
) {
  return { mode, competitionId, people, buysSocialTicket };
}

describe('findRegistrationConflicts', () => {
  it('treats a repeat registration for the same competition as a duplicate', () => {
    const conflicts = findRegistrationConflicts(
      eventContent,
      [record({ competitionId: 'ctf' })],
      candidate('ctf'),
    );
    expect(conflicts).toMatchObject([{ kind: 'duplicate_entry', matchedOn: 'email' }]);
  });

  it('blocks a clashing competition matched by email OR phone, even if other fields differ', () => {
    const existing = [record({ competitionId: 'cloud-quest' })];
    const byEmail = candidate('vibe-coding', [you('PARTICIPANT@example.com ', '0311 9999999')]);
    const byPhone = candidate('vibe-coding', [you('someone.else@example.com', '+92 300 1111111')]);
    expect(findRegistrationConflicts(eventContent, existing, byEmail)).toMatchObject([
      { kind: 'clash', matchedOn: 'email', existingCompetitionId: 'cloud-quest' },
    ]);
    expect(findRegistrationConflicts(eventContent, existing, byPhone)).toMatchObject([
      { kind: 'clash', matchedOn: 'phone' },
    ]);
  });

  it('checks team members, not only the captain', () => {
    const existing = [
      record({
        competitionId: 'chess',
        participant: participant({ email: 'm3@example.com', phone: '0333 3333333' }),
      }),
    ];
    const squad = team(3, {
      members: [member(2), member(3, { email: 'm3@example.com' }), member(4)],
    });
    const people = [
      you('captain@example.com', '0300 7777777'),
      ...squad.members.map((m, i) => toIdentity(`Member ${i + 2} (${m.name})`, m.email, m.phone)),
    ];
    expect(
      findRegistrationConflicts(eventContent, existing, candidate('pubg-mobile', people)),
    ).toMatchObject([{ kind: 'clash', person: 'Member 3 (Member 3)' }]);
  });

  it('matches against team members of existing registrations', () => {
    const existing = [
      record({
        competitionId: 'launchpad-live',
        team: team(1, { members: [member(2, { phone: '0345 5555555' })] }),
      }),
    ];
    const conflicts = findRegistrationConflicts(
      eventContent,
      existing,
      candidate('mun', [you('new@example.com', '0345-5555555')]),
    );
    expect(conflicts).toMatchObject([{ kind: 'clash', matchedOn: 'phone' }]);
  });

  it('releases the lock for rejected registrations', () => {
    const existing = [record({ competitionId: 'ctf', status: 'rejected' })];
    expect(findRegistrationConflicts(eventContent, existing, candidate('ctf'))).toEqual([]);
  });

  it('allows competitions in different clash groups once a schedule is configured', () => {
    const content = structuredClone(eventContent);
    content.clashGroups = [
      {
        id: 'morning',
        label: 'Morning',
        description: '',
        competitionIds: ['cloud-quest'],
        confirmed: true,
      },
      {
        id: 'afternoon',
        label: 'Afternoon',
        description: '',
        competitionIds: ['vibe-coding'],
        confirmed: true,
      },
    ];
    const existing = [record({ competitionId: 'cloud-quest' })];
    expect(findRegistrationConflicts(content, existing, candidate('vibe-coding'))).toEqual([]);
    expect(findRegistrationConflicts(content, existing, candidate('cloud-quest'))).toMatchObject([
      { kind: 'duplicate_entry' },
    ]);
    // A second competition is fine, but not a second paid DJ Night ticket.
    const withTicket = [record({ competitionId: 'cloud-quest', socialEntitlement: 'addon' })];
    expect(findRegistrationConflicts(content, withTicket, candidate('vibe-coding'))).toEqual([]);
    expect(
      findRegistrationConflicts(
        content,
        withTicket,
        candidate('vibe-coding', undefined, 'competition', true),
      ),
    ).toMatchObject([{ kind: 'social_already_held' }]);
  });

  it('keeps social-only tickets out of competition clash groups', () => {
    const social = [
      record({ mode: 'social_only', competitionId: null, socialEntitlement: 'standalone' }),
    ];
    expect(findRegistrationConflicts(eventContent, social, candidate('ctf'))).toEqual([]);
  });

  it('prevents duplicate standalone social tickets', () => {
    const social = [
      record({ mode: 'social_only', competitionId: null, socialEntitlement: 'standalone' }),
    ];
    expect(
      findRegistrationConflicts(eventContent, social, candidate(null, undefined, 'social_only')),
    ).toMatchObject([{ kind: 'duplicate_social_ticket' }]);
  });

  it('counts an external team leader’s included ticket as theirs', () => {
    const team = [
      record({
        competitionId: 'launchpad-live',
        socialEntitlement: 'included_coverage_unresolved',
      }),
    ];
    expect(
      findRegistrationConflicts(eventContent, team, candidate(null, undefined, 'social_only')),
    ).toMatchObject([{ kind: 'social_already_held' }]);
  });

  it('flags a social ticket for someone whose entry already includes one', () => {
    const entry = [record({ competitionId: 'mun', socialEntitlement: 'included' })];
    expect(
      findRegistrationConflicts(eventContent, entry, candidate(null, undefined, 'social_only')),
    ).toMatchObject([{ kind: 'social_already_held' }]);
    const standalone = [
      record({ mode: 'social_only', competitionId: null, socialEntitlement: 'standalone' }),
    ];
    expect(
      findRegistrationConflicts(
        eventContent,
        standalone,
        candidate('chess', undefined, 'competition', true),
      ),
    ).toMatchObject([{ kind: 'social_already_held' }]);
  });

  it('describes conflicts in plain language', () => {
    const [conflict] = findRegistrationConflicts(
      eventContent,
      [record({ competitionId: 'cloud-quest' })],
      candidate('mun'),
    );
    expect(conflict && describeConflict(conflict, () => 'Cloud Quest')).toBe(
      'You are already registered for Cloud Quest, which runs at the same time.',
    );
  });
});

describe('canTransition', () => {
  it('allows pending to move to confirmed or rejected only', () => {
    expect(canTransition('pending_verification', 'confirmed')).toBe(true);
    expect(canTransition('pending_verification', 'rejected')).toBe(true);
    expect(canTransition('confirmed', 'confirmed')).toBe(false);
    expect(canTransition('confirmed', 'rejected')).toBe(false);
    expect(canTransition('rejected', 'confirmed')).toBe(false);
  });
});
