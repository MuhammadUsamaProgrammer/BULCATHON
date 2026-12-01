import { describe, expect, it } from 'vitest';
import {
  countCompetitionsByCategory,
  findCompetitionBySlug,
  getEventStats,
  getPrizePoolTotal,
  getPublicCommunityPrograms,
  getVisibleCompetitions,
} from '@/domain/content';
import { getCountdownTarget, getEventTiming } from '@/domain/eventDate';
import type { CompetitionId } from '@/domain/types';
import { validateEventContent } from '@/domain/validateContent';
import { eventContent } from './eventContent';

const EXPECTED_IDS: CompetitionId[] = [
  'cloud-quest',
  'data-hackathon',
  'vibe-coding',
  'ctf',
  'graphic-design',
  'launchpad-live',
  'mun',
  'chess',
  'tekken',
  'fifa',
  'pubg-mobile',
];

const competition = (id: CompetitionId) => {
  const found = findCompetitionBySlug(eventContent, id);
  if (!found) throw new Error(`Missing competition ${id}`);
  return found;
};

describe('canonical event content', () => {
  it('passes structural validation with no issues', () => {
    expect(validateEventContent(eventContent)).toEqual([]);
  });

  it('contains exactly the 11 competition IDs from the brief', () => {
    expect(eventContent.competitions.map((c) => c.id)).toEqual(EXPECTED_IDS);
    expect(getVisibleCompetitions(eventContent)).toHaveLength(11);
  });

  it('splits competitions into Tech 4, Creative 1, Business 1, Debate 1, Gaming 4', () => {
    expect(countCompetitionsByCategory(getVisibleCompetitions(eventContent))).toEqual({
      all: 11,
      tech: 4,
      creative: 1,
      business: 1,
      debate: 1,
      gaming: 4,
    });
  });

  it('totals a Rs 88,000 cash prize pool (11 × 5,000 + 3,000)', () => {
    expect(getPrizePoolTotal(eventContent.competitions)).toBe(88_000);
    for (const c of eventContent.competitions) {
      expect(c.prizes.winner.amount).toBe(5000);
      expect(c.prizes.runnerUp.amount).toBe(3000);
    }
  });

  it('reports 11 competitions, 2 free sessions, 5 societies and the prize pool', () => {
    expect(getEventStats(eventContent)).toEqual({
      competitionCount: 11,
      freeSessionCount: 2,
      societyCount: 5,
      prizePool: 88_000,
    });
  });

  it('has one organizer and four collaborators', () => {
    const roles = eventContent.societies.map((s) => [s.id, s.role]);
    expect(roles).toEqual([
      ['gdgoc-bulc', 'organizer'],
      ['debates-bulc', 'collaborator'],
      ['rizq-bulc', 'collaborator'],
      ['owasp-bulc', 'collaborator'],
      ['canva-bulc', 'collaborator'],
    ]);
  });

  it('assigns each competition to the society named in the brief', () => {
    const bySociety = Object.fromEntries(eventContent.competitions.map((c) => [c.id, c.societyId]));
    expect(bySociety).toEqual({
      'cloud-quest': 'gdgoc-bulc',
      'data-hackathon': 'gdgoc-bulc',
      'vibe-coding': 'gdgoc-bulc',
      ctf: 'owasp-bulc',
      'graphic-design': 'canva-bulc',
      'launchpad-live': 'rizq-bulc',
      mun: 'debates-bulc',
      chess: 'rizq-bulc',
      tekken: 'rizq-bulc',
      fifa: 'rizq-bulc',
      'pubg-mobile': 'rizq-bulc',
    });
  });

  describe('fee tiers', () => {
    it.each([
      'cloud-quest',
      'data-hackathon',
      'vibe-coding',
      'ctf',
      'graphic-design',
    ] as CompetitionId[])(
      '%s: per person, BULC 300 + optional social, outsider 1,000 incl. social',
      (id) => {
        const { fee } = competition(id);
        expect(fee.basis).toBe('per_person');
        expect(fee.bulc).toEqual({
          amount: 300,
          social: 'optional_addon',
          socialCoverage: 'registrant',
        });
        expect(fee.outsider).toEqual({
          amount: 1000,
          social: 'included',
          socialCoverage: 'registrant',
        });
      },
    );

    it.each(['chess', 'tekken', 'fifa'] as CompetitionId[])(
      '%s: per person per game, BULC 300, outsider 1,000 incl. social',
      (id) => {
        const { fee } = competition(id);
        expect(fee.basis).toBe('per_person_per_game');
        expect(fee.bulc.amount).toBe(300);
        expect(fee.outsider).toEqual({
          amount: 1000,
          social: 'included',
          socialCoverage: 'registrant',
        });
      },
    );

    it('PUBG Mobile: flat per squad, BULC 1,000, outsider 2,500, team coverage unresolved', () => {
      const { fee, entry } = competition('pubg-mobile');
      expect(fee.basis).toBe('per_squad');
      expect(fee.bulc.amount).toBe(1000);
      expect(fee.outsider.amount).toBe(2500);
      expect(fee.outsider.social).toBe('included');
      expect(fee.bulc.socialCoverage).toBe('unresolved_team');
      expect(fee.outsider.socialCoverage).toBe('unresolved_team');
      expect(entry).toMatchObject({ kind: 'team', minMembers: 4, maxMembers: 4 });
    });

    it('Launchpad Live: flat per team of 1–4, BULC 1,000, outsider 2,500', () => {
      const { fee, entry } = competition('launchpad-live');
      expect(fee.basis).toBe('per_team');
      expect(fee.bulc.amount).toBe(1000);
      expect(fee.outsider.amount).toBe(2500);
      expect(fee.outsider.socialCoverage).toBe('unresolved_team');
      expect(entry).toMatchObject({ kind: 'team', minMembers: 1, maxMembers: 4 });
    });

    it('MUN: per delegate, BULC 1,000 and outsider 1,500, both include social', () => {
      const { fee } = competition('mun');
      expect(fee.basis).toBe('per_delegate');
      expect(fee.bulc).toEqual({ amount: 1000, social: 'included', socialCoverage: 'registrant' });
      expect(fee.outsider).toEqual({
        amount: 1500,
        social: 'included',
        socialCoverage: 'registrant',
      });
    });

    it('social ticket: standalone BULC 500 / outsider 1,000, BULC add-on 500', () => {
      expect(eventContent.socialTicket.standalone).toEqual({ bulc: 500, outsider: 1000 });
      expect(eventContent.socialTicket.bulcAddOn).toBe(500);
    });
  });

  it('labels MUN awards and awards PUBG prizes per squad', () => {
    const mun = competition('mun');
    expect(mun.prizes.winner.label).toBe('Best Delegate');
    expect(mun.prizes.runnerUp.label).toBe('Outstanding Delegate');
    expect(mun.prizes.additional).toEqual([
      { label: 'Honourable Mentions', amount: null, note: 'Certificates' },
    ]);
    expect(competition('pubg-mobile').prizes.awardedPer).toBe('squad');
    expect(competition('launchpad-live').prizes.opportunityPackage).not.toBeNull();
  });

  it('caps CTF at 25 individual seats and leaves every other format uncapped', () => {
    for (const c of eventContent.competitions) {
      if (c.id === 'ctf') {
        expect(c.capacity).toEqual({ cap: 25, unit: 'participants' });
      } else {
        expect(c.capacity.cap).toBeNull();
      }
    }
  });

  it('puts all 11 paid competitions in one unconfirmed clash group', () => {
    expect(eventContent.clashGroups).toHaveLength(1);
    expect(eventContent.clashGroups[0]?.competitionIds).toEqual(EXPECTED_IDS);
    expect(eventContent.clashGroups[0]?.confirmed).toBe(false);
  });

  it('lists two free, informational sessions with speakers to be announced', () => {
    expect(eventContent.sessions.map((s) => s.id)).toEqual(['professors-panel', 'tedtalk']);
    for (const session of eventContent.sessions) {
      expect(session.freeEntry).toBe(true);
      expect(session.registrationRequired).toBe(false);
      expect(session.speakersConfirmed).toBe(false);
      expect(session.speakers).toEqual([]);
    }
  });

  it('keeps the unconfirmed event date out of the countdown', () => {
    expect(eventContent.event.date.confirmed).toBe(false);
    expect(getCountdownTarget(eventContent.event.date)).toBeNull();
    expect(getEventTiming(eventContent.event.date)).toEqual({
      state: 'unconfirmed',
      label: 'Date to be announced',
    });
  });

  it('hides RIZQ Little Stars until confirmed', () => {
    expect(getPublicCommunityPrograms(eventContent)).toEqual([]);
  });

  it('contains no invented contact details, payment accounts or refund policy', () => {
    expect(eventContent.event.contact).toEqual({ email: null, whatsapp: null, instagram: null });
    expect(eventContent.payment.methods).toEqual([]);
    expect(eventContent.payment.refundPolicy).toBeNull();
    expect(eventContent.registration.liveRegistrationEnabled).toBe(false);
    for (const society of eventContent.societies) {
      expect(society.links).toEqual([]);
      expect(society.logo).toBeNull();
    }
  });
});
