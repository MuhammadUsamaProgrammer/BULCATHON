import { existsSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import {
  countCompetitionsByCategory,
  findCompetitionBySlug,
  getCompetitionPrizePool,
  getEventStats,
  getPrizePoolTotal,
  getVisibleCompetitions,
  resolveContentTokens,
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

  it('splits competitions into Tech 4, Creative 1, Startup 1, Debate 1, Gaming 4', () => {
    expect(countCompetitionsByCategory(getVisibleCompetitions(eventContent))).toEqual({
      all: 11,
      tech: 4,
      creative: 1,
      startup: 1,
      debate: 1,
      gaming: 4,
    });
  });

  it('totals a Rs 88,000 cash prize pool (55,000 to winners, 33,000 to runners-up)', () => {
    expect(getPrizePoolTotal(eventContent.competitions)).toBe(88_000);
    let winners = 0;
    let runnersUp = 0;
    for (const c of eventContent.competitions) {
      expect(c.prizes.winner.amount).toBe(5000);
      expect(c.prizes.runnerUp.amount).toBe(3000);
      winners += c.prizes.winner.amount ?? 0;
      runnersUp += c.prizes.runnerUp.amount ?? 0;
    }
    expect([winners, runnersUp]).toEqual([55_000, 33_000]);
  });

  it('gives every competition card a Rs 8,000 prize pool, never multiplied by members (F05)', () => {
    for (const c of eventContent.competitions) {
      expect(getCompetitionPrizePool(c)).toBe(8000);
    }
  });

  it('reports 11 competitions, 5 divisions, 2 free sessions, 6 societies and the prize pool', () => {
    expect(getEventStats(eventContent)).toEqual({
      competitionCount: 11,
      divisionCount: 5,
      freeSessionCount: 2,
      societyCount: 6,
      prizePool: 88_000,
    });
  });

  it('has GDGoC BULC and the Debating Society as equal organizers, then four co-organizers', () => {
    const roles = eventContent.societies.map((s) => [s.id, s.name, s.role]);
    expect(roles).toEqual([
      ['gdgoc-bulc', 'Google Developer Groups on Campus BULC', 'organizer'],
      ['debates-bulc', 'Debating Society, Bahria University', 'organizer'],
      ['tedx-bahria', 'TEDx Bahria University', 'co-organizer'],
      ['owasp-bulc', 'OWASP BULC Chapter', 'co-organizer'],
      ['rizq-bulc', 'RIZQ BULC Chapter', 'co-organizer'],
      ['canva-bulc', 'Canva Student Community BULC', 'co-organizer'],
    ]);
    expect(eventContent.event.organizerIds).toEqual(['gdgoc-bulc', 'debates-bulc']);
    expect(eventContent.event.about).toContain('Organized by GDGoC BULC & Debating Society');
    expect(eventContent.event.invitation[0]).toMatch(/^GDGoC BULC & Debating Society, together/);
    expect(JSON.stringify(eventContent)).not.toMatch(/Organized by GDGoC BULC with/);
  });

  it("credits the TEDTalk Session to TEDx and the Professors' Panel to GDGoC", () => {
    const bySession = Object.fromEntries(eventContent.sessions.map((s) => [s.id, s.societyId]));
    expect(bySession).toEqual({ 'professors-panel': 'gdgoc-bulc', tedtalk: 'tedx-bahria' });
  });

  it('groups the four games in the RIZQ Gaming Arena', () => {
    expect(eventContent.groups).toHaveLength(1);
    expect(eventContent.groups[0]).toMatchObject({
      id: 'gaming-arena',
      name: 'BULCATHON Gaming Arena',
      societyId: 'rizq-bulc',
    });
    const arena = eventContent.competitions.filter((c) => c.groupId === 'gaming-arena');
    expect(arena.map((c) => c.id)).toEqual(['chess', 'tekken', 'fifa', 'pubg-mobile']);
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

    it('PUBG Mobile: flat per squad, BULC 1,000, outsider 2,500, DJ Night per member', () => {
      const { fee, entry } = competition('pubg-mobile');
      expect(fee.basis).toBe('per_squad');
      expect(fee.bulc.amount).toBe(1000);
      expect(fee.outsider.amount).toBe(2500);
      expect(fee.outsider.social).toBe('included');
      expect(fee.bulc.socialCoverage).toBe('every_member');
      expect(fee.outsider.socialCoverage).toBe('every_member');
      expect(entry).toMatchObject({ kind: 'team', minMembers: 4, maxMembers: 4 });
    });

    it('Launchpad Live: flat per team of 1–4, BULC 1,000, outsider 2,500', () => {
      const { fee, entry } = competition('launchpad-live');
      expect(fee.basis).toBe('per_team');
      expect(fee.bulc.amount).toBe(1000);
      expect(fee.outsider.amount).toBe(2500);
      expect(fee.outsider.socialCoverage).toBe('every_member');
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

    it('DJ Night: standalone BULC 500 / outsider 1,000, BULC add-on 500', () => {
      expect(eventContent.djNight.name).toBe('DJ Night');
      expect(eventContent.djNight.standalone).toEqual({ bulc: 500, outsider: 1000 });
      expect(eventContent.djNight.bulcAddOn).toBe(500);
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
    expect(competition('launchpad-live').prizes.opportunityPackage).toMatchObject({
      title: 'Winning team opportunity',
      providedBy: 'rizq-bulc',
    });
  });

  it('states the Launchpad opportunity conditions without promising acceptance', () => {
    const pkg = competition('launchpad-live').prizes.opportunityPackage;
    expect(pkg?.items.join(' ')).toContain('Musa Aamir');
    expect(pkg?.items.join(' ')).toContain('3 Zero Club');
    expect(pkg?.disclaimer).toContain('subject to mentor availability and eligibility');
    expect(pkg?.disclaimer).toContain('its own review and approval');
  });

  it('migrates the full Dec 10 rules for every competition', () => {
    for (const c of eventContent.competitions) {
      expect(c.sections.overview, c.id).not.toBeNull();
      expect(c.sections.rules, c.id).not.toBeNull();
    }
    const text = (id: CompetitionId) => JSON.stringify(competition(id).sections);
    expect(text('cloud-quest')).toContain('FullName_Cloud');
    expect(text('cloud-quest')).toContain('MCQ Google Form');
    expect(text('cloud-quest')).not.toContain('PDF');
    expect(text('data-hackathon')).toContain('150 minutes.');
    expect(text('graphic-design')).toContain('AI-generated images, designs or text');
    expect(text('launchpad-live')).toContain(
      'Pitch deck submission is mandatory for Launchpad Live. Submission instructions and the deadline will be communicated separately by the organizers.',
    );
    expect(competition('launchpad-live').extraFields.map((f) => f.key)).not.toContain('pitchDeck');
    expect(
      competition('mun').sections.rules?.find((b) => b.heading === 'Proceedings')?.steps,
    ).toHaveLength(7);
    expect(text('tekken')).toContain('Tekken 7');
    expect(text('fifa')).toContain('EA Sports FC 25');
    expect(competition('pubg-mobile').sections.judging?.[0]?.table?.rows).toEqual([
      ['Points', '10', '6', '5', '4', '3', '2', '1'],
    ]);
  });

  it('keeps the official AI policies: allowed for Vibe Coding, forbidden for Graphic Design', () => {
    expect(JSON.stringify(competition('vibe-coding').sections)).toContain(
      'AI-generated code is encouraged.',
    );
    expect(JSON.stringify(competition('graphic-design').sections)).toContain('AI design tools');
  });

  it('carries none of the superseded 30 Nov details', () => {
    const all = JSON.stringify(eventContent);
    for (const stale of [
      '17 December',
      '2026-12-17',
      'Debates Society',
      'natural language processing',
      'submission.csv',
      'Canva Student Chapter',
      'Little Stars',
      '"business"',
      'social ticket',
      'register your seat',
      'Build a Secure Google Cloud Network',
      '2 hr 15 min',
      '5-minute pitch',
      'Limited to 25 seats',
      'transaction ID',
    ]) {
      expect(all, stale).not.toContain(stale);
    }
  });

  it('lists the ten general rules with resolved DJ Night prices', () => {
    expect(eventContent.generalRules.map((r) => r.title)).toEqual([
      'Eligibility',
      'Entry',
      'Devices and internet',
      'Fees',
      'Prizes',
      'One competition per time slot',
      'Integrity',
      'Conduct',
      'Belongings',
      'Decisions',
    ]);
    const fees = eventContent.generalRules.find((r) => r.id === 'fees');
    expect(resolveContentTokens(fees?.text ?? '', eventContent)).toContain('Rs 500');
  });

  it('applies the reviewer wording overrides to the invitation (F03, F06)', () => {
    const invitation = eventContent.event.invitation.join(' ');
    expect(invitation).toContain('16 December 2026');
    expect(invitation).toContain(
      'Pick your format, register, and come ready to Think. Build. Lead.',
    );
    expect(invitation).not.toMatch(/every other university|your seat/);
    expect(eventContent.event.about).toContain('closes with a DJ Night');
  });

  it('keeps the internal CTF cap of 25 (never shown publicly) and no other caps', () => {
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

  it('confirms 16 December 2026 without inventing a start time (F02)', () => {
    const { date } = eventContent.event;
    expect(date).toMatchObject({
      proposedDate: '2026-12-16',
      confirmed: true,
      startsAt: null,
      timeZone: 'Asia/Karachi',
    });
    const before = new Date('2026-12-11T09:00:00Z');
    expect(getEventTiming(date, before)).toMatchObject({
      state: 'upcoming',
      label: 'Wednesday, 16 December 2026',
      precision: 'day',
    });
    expect(getCountdownTarget(date, before)?.toISOString()).toBe('2026-12-15T19:00:00.000Z');
  });

  it('contains no invented contact details, and only the confirmed payment account and refund policy', () => {
    expect(eventContent.event.contact).toEqual({
      email: 'gdgoc.bulc@bahria.edu.pk',
      whatsapp: null,
      instagram: null,
    });
    expect(eventContent.payment.methods).toEqual([
      expect.objectContaining({
        kind: 'bank',
        bankName: 'Allied Bank (ABL)',
        accountTitle: 'MUHAMMAD SHAH ZAMAN',
        accountNumber: '02200010137592730015',
      }),
    ]);
    expect(eventContent.payment.refundPolicy).toMatch(
      /^Registrations cancelled by participants are non-refundable\./,
    );
    expect(eventContent.registration.liveRegistrationEnabled).toBe(false);
  });

  it('links each society to its official Instagram account and nothing else', () => {
    expect(
      Object.fromEntries(
        eventContent.societies.map((s) => [s.id, s.links.map((l) => [l.platform, l.url])]),
      ),
    ).toEqual({
      'gdgoc-bulc': [['instagram', 'https://www.instagram.com/gdgoc.bulc']],
      'tedx-bahria': [['instagram', 'https://www.instagram.com/tedxbulc']],
      'owasp-bulc': [['instagram', 'https://www.instagram.com/owasp.bulc']],
      'rizq-bulc': [['instagram', 'https://www.instagram.com/rizq.bulc']],
      'debates-bulc': [['instagram', 'https://www.instagram.com/bulc.debatingsociety']],
      'canva-bulc': [['instagram', 'https://www.instagram.com/canva.bulc']],
    });
  });

  it('uses the official Data Hackathon format without changing its registration setup', () => {
    const data = competition('data-hackathon');
    expect(data.summary).toBe(
      'A 150-minute solo data competition where students from different universities investigate a cybersecurity incident at a fictional payment processor.',
    );
    expect(data.sections.rules?.[0]?.table?.rows.map((row) => row[0])).toEqual([
      'Participation',
      'Duration',
      'Structure',
      'Materials',
      'Tools',
      'Evaluation',
      'Progression',
    ]);
    expect(data.sections.submission).toBeNull();
    expect(data.sections.judging).toBeNull();
    // Registration configuration stays as it was: solo entry, same fees and prizes.
    expect(data.entry).toEqual({ kind: 'individual', label: 'Individual' });
    expect(data.fee.basis).toBe('per_person');
    expect([data.fee.bulc.amount, data.fee.outsider.amount]).toEqual([300, 1000]);
    expect(data.capacity).toEqual({ cap: null, unit: 'participants' });
    expect([data.prizes.winner.amount, data.prizes.runnerUp.amount]).toEqual([5000, 3000]);
    expect(data.rulesDocument?.href).toBe('/downloads/bulcathon-data-competition-format.docx');
    expect(existsSync(`public${data.rulesDocument?.href}`)).toBe(true);
  });

  it('uses the supplied logo for every society and the venue (F01)', () => {
    for (const society of eventContent.societies) {
      expect(society.logo?.src).toMatch(/^\/assets\/societies\/[a-z-]+\.webp$/);
      expect(society.logo?.width).toBe(society.logo?.height);
    }
    expect(eventContent.event.venue.logo?.src).toBe('/assets/societies/bahria-university.webp');
    // The 200px university mark is never declared larger than its source.
    expect(eventContent.event.venue.logo?.width).toBe(200);
  });
});
