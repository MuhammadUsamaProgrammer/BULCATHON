import { describe, expect, it } from 'vitest';
import { eventContent } from '@/data/eventContent';
import type { Competition, EventContent } from './types';
import {
  assertValidEventContent,
  InvalidContentError,
  validateEventContent,
} from './validateContent';

/** Deep-clones canonical content so each test can corrupt its own copy. */
function cloneContent(): EventContent {
  return structuredClone(eventContent);
}

function competitionIn(content: EventContent, id: Competition['id']): Competition {
  const found = content.competitions.find((c) => c.id === id);
  if (!found) throw new Error(`Missing competition ${id}`);
  return found;
}

function messagesFor(content: EventContent): string[] {
  return validateEventContent(content).map((issue) => `${issue.path}: ${issue.message}`);
}

describe('validateEventContent', () => {
  it('accepts the canonical dataset', () => {
    expect(() => assertValidEventContent(eventContent)).not.toThrow();
  });

  it('detects duplicate competition IDs and mismatched slugs', () => {
    const content = cloneContent();
    const copy = structuredClone(competitionIn(content, 'chess'));
    content.competitions.push(copy);
    competitionIn(content, 'tekken').slug = 'fifa';
    const messages = messagesFor(content);
    expect(messages).toContainEqual(expect.stringContaining('Duplicate competition ID "chess"'));
    expect(messages).toContainEqual(expect.stringContaining('competitions[tekken].slug'));
  });

  it('detects broken society references', () => {
    const content = cloneContent();
    (competitionIn(content, 'ctf') as { societyId: string }).societyId = 'unknown-society';
    expect(messagesFor(content)).toContainEqual(
      expect.stringContaining('References unknown society "unknown-society"'),
    );
  });

  it('requires the event organizers to match the organizer-role societies', () => {
    const demoted = cloneContent();
    const debating = demoted.societies.find((society) => society.id === 'debates-bulc');
    if (debating) debating.role = 'co-organizer';
    expect(messagesFor(demoted)).toContainEqual(
      expect.stringContaining('event.organizerIds: Event organizers must be exactly'),
    );

    const duplicated = cloneContent();
    duplicated.event.organizerIds.push('debates-bulc');
    expect(messagesFor(duplicated)).toContainEqual(
      expect.stringContaining('Organizer "debates-bulc" is listed twice'),
    );

    const none = cloneContent();
    none.event.organizerIds = [];
    expect(messagesFor(none)).toContainEqual(
      expect.stringContaining('At least one organizer is required'),
    );
  });

  it.each([
    ['negative', -300],
    ['fractional', 299.5],
    ['implausibly large', 1_000_000],
  ])('detects a %s fee', (_label, amount) => {
    const content = cloneContent();
    competitionIn(content, 'vibe-coding').fee.bulc.amount = amount;
    expect(messagesFor(content)).toContainEqual(
      expect.stringContaining('competitions[vibe-coding].fee.bulc.amount'),
    );
  });

  it('detects impossible team ranges', () => {
    const content = cloneContent();
    const launchpad = competitionIn(content, 'launchpad-live');
    if (launchpad.entry.kind !== 'team') throw new Error('expected team entry');
    launchpad.entry.minMembers = 5;
    launchpad.entry.maxMembers = 4;
    expect(messagesFor(content)).toContainEqual(
      expect.stringContaining('Minimum team size exceeds maximum'),
    );

    const zero = cloneContent();
    const pubg = competitionIn(zero, 'pubg-mobile');
    if (pubg.entry.kind !== 'team') throw new Error('expected team entry');
    pubg.entry.minMembers = 0;
    expect(messagesFor(zero)).toContainEqual(
      expect.stringContaining('Team sizes must be positive integers'),
    );
  });

  it('detects a team fee basis on an individual competition and vice versa', () => {
    const content = cloneContent();
    competitionIn(content, 'chess').fee.basis = 'per_squad';
    competitionIn(content, 'pubg-mobile').fee.basis = 'per_person';
    const messages = messagesFor(content);
    expect(messages).toContainEqual(expect.stringContaining('competitions[chess].fee.basis'));
    expect(messages).toContainEqual(expect.stringContaining('competitions[pubg-mobile].fee.basis'));
  });

  it('detects invalid prizes and seat caps', () => {
    const content = cloneContent();
    competitionIn(content, 'mun').prizes.runnerUp.amount = 9000;
    competitionIn(content, 'ctf').capacity.cap = 0;
    competitionIn(content, 'pubg-mobile').capacity.unit = 'participants';
    const messages = messagesFor(content);
    expect(messages).toContainEqual(
      expect.stringContaining('Runner-up prize exceeds winner prize'),
    );
    expect(messages).toContainEqual(expect.stringContaining('competitions[ctf].capacity.cap'));
    expect(messages).toContainEqual(
      expect.stringContaining('competitions[pubg-mobile].capacity.unit'),
    );
  });

  it('detects judging weights that do not add up to 100%', () => {
    const content = cloneContent();
    const weights = competitionIn(content, 'vibe-coding').sections.judging?.[0]?.weights;
    if (!weights?.[0]) throw new Error('expected weights');
    weights[0].percent = 30;
    expect(messagesFor(content)).toContainEqual(expect.stringContaining('add up to 105%'));
  });

  it('detects clash groups that reference unknown competitions', () => {
    const content = cloneContent();
    (content.clashGroups[0]?.competitionIds as string[]).push('robot-wars');
    expect(messagesFor(content)).toContainEqual(
      expect.stringContaining('References unknown competition "robot-wars"'),
    );
  });

  it('rejects timestamps without an explicit offset and inverted event times', () => {
    const content = cloneContent();
    content.registration.deadline = '2026-12-10T23:59:00';
    content.event.date.startsAt = '2026-12-17T09:00:00+05:00';
    content.event.date.endsAt = '2026-12-17T08:00:00+05:00';
    const messages = messagesFor(content);
    expect(messages).toContainEqual(expect.stringContaining('registration.deadline'));
    expect(messages).toContainEqual(expect.stringContaining('End time must be after start time'));
  });

  it('blocks live registration without approved payment methods', () => {
    const content = cloneContent();
    content.registration.liveRegistrationEnabled = true;
    content.payment.methods = [];
    expect(messagesFor(content)).toContainEqual(
      expect.stringContaining('Live registration cannot be enabled'),
    );
  });

  it('rejects non-https or unlabelled social links', () => {
    const content = cloneContent();
    content.societies[0]?.links.push({ platform: 'instagram', label: '', url: '#' });
    const messages = messagesFor(content);
    expect(messages).toContainEqual(expect.stringContaining('absolute https URLs'));
    expect(messages).toContainEqual(expect.stringContaining('accessible label'));
  });

  it('rejects unknown competition groups and unresolved general-rule tokens', () => {
    const content = cloneContent();
    content.groups = [];
    const rule = content.generalRules[0];
    if (!rule) throw new Error('expected a general rule');
    rule.text += ' {{dj.vipPrice}}';
    const messages = messagesFor(content);
    expect(messages).toContainEqual(expect.stringContaining('unknown group "gaming-arena"'));
    expect(messages).toContainEqual(expect.stringContaining('Rule contains an unknown'));
  });

  it('requires a calendar date or start time once the date is confirmed', () => {
    const content = cloneContent();
    content.event.date.proposedDate = null;
    expect(messagesFor(content)).toContainEqual(
      expect.stringContaining('confirmed date needs a calendar date'),
    );
  });

  it('keeps featured cards scannable and the invitation non-empty', () => {
    const content = cloneContent();
    const launchpad = content.competitions.find((c) => c.id === 'launchpad-live');
    if (!launchpad?.featured) throw new Error('expected a featured Launchpad card');
    launchpad.featured.tags.push('A tag that is far too long to scan at a glance on a card');
    launchpad.featured.highlights.push({ title: 'Mentorship', detail: ' ' });
    content.event.invitation = [];
    const messages = messagesFor(content);
    expect(messages).toContainEqual(expect.stringContaining('Feature tags must be'));
    expect(messages).toContainEqual(expect.stringContaining('need a title and detail'));
    expect(messages).toContainEqual(expect.stringContaining('Invitation paragraphs'));
  });

  it('flags unknown FAQ tokens', () => {
    const content = cloneContent();
    content.faqs[0]?.answer.push('Costs {{dj.vipPrice}}.');
    expect(messagesFor(content)).toContainEqual(expect.stringContaining('unknown {{token}}'));
  });

  it('throws an InvalidContentError listing every issue', () => {
    const content = cloneContent();
    competitionIn(content, 'ctf').fee.outsider.amount = -1;
    expect(() => assertValidEventContent(content)).toThrow(InvalidContentError);
  });
});
