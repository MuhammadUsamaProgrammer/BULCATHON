import type { RegistrationStatusValue } from './types';

const TRANSITIONS: Record<RegistrationStatusValue, RegistrationStatusValue[]> = {
  pending_verification: ['confirmed', 'rejected'],
  // Reversals need a separate, approved policy; they are not implicit edits.
  confirmed: [],
  rejected: [],
};

export function canTransition(from: RegistrationStatusValue, to: RegistrationStatusValue): boolean {
  return TRANSITIONS[from].includes(to);
}
