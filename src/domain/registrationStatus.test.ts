import { describe, expect, it } from 'vitest';
import { eventContent } from '@/data/eventContent';
import {
  getCompetitionRegistrationStatus,
  getGlobalRegistrationStatus,
} from './registrationStatus';
import type { Competition, EventContent } from './types';

function setup(mutate?: (content: EventContent) => void) {
  const content = structuredClone(eventContent);
  mutate?.(content);
  const ctf = content.competitions.find((c) => c.id === 'ctf') as Competition;
  return { content, ctf };
}

describe('registration status', () => {
  it('is open by default in the demo configuration', () => {
    const { content, ctf } = setup();
    expect(getGlobalRegistrationStatus(content).open).toBe(true);
    expect(getCompetitionRegistrationStatus(content, ctf, 25).open).toBe(true);
  });

  it('closes everything when the global switch is off', () => {
    const { content, ctf } = setup((c) => {
      c.registration.globalOpen = false;
    });
    expect(getCompetitionRegistrationStatus(content, ctf, 25)).toEqual({
      open: false,
      reason: 'global_closed',
      message: 'Registration is currently closed.',
    });
  });

  it('closes after the deadline, using the absolute instant', () => {
    const { content, ctf } = setup((c) => {
      c.registration.deadline = '2026-12-10T23:59:00+05:00';
    });
    expect(
      getCompetitionRegistrationStatus(content, ctf, 25, new Date('2026-12-10T18:58:00Z')).open,
    ).toBe(true);
    expect(
      getCompetitionRegistrationStatus(content, ctf, 25, new Date('2026-12-10T18:59:00Z')).reason,
    ).toBe('deadline_passed');
  });

  it('respects the per-competition switch', () => {
    const { content, ctf } = setup((c) => {
      (c.competitions.find((x) => x.id === 'ctf') as Competition).registrationOpen = false;
    });
    expect(getCompetitionRegistrationStatus(content, ctf, 10).reason).toBe('competition_closed');
  });

  it('closes a capped competition at zero remaining seats', () => {
    const { content, ctf } = setup();
    expect(getCompetitionRegistrationStatus(content, ctf, 1).open).toBe(true);
    expect(getCompetitionRegistrationStatus(content, ctf, 0).reason).toBe('sold_out');
    expect(getCompetitionRegistrationStatus(content, ctf, null).open).toBe(true);
    expect(getCompetitionRegistrationStatus(content, ctf, undefined).open).toBe(true);
  });
});
