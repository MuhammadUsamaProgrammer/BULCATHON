/**
 * Pakistani CNIC helpers. These check the format only (13 digits, optionally
 * written as 12345-1234567-1); they do not verify anyone's identity.
 */

const DASHED = /^\d{5}-\d{7}-\d$/;
const PLAIN = /^\d{13}$/;

/** Prefix of the synthetic CNICs the demo accepts (no real CNIC starts with 0). */
export const SYNTHETIC_CNIC_PREFIX = '00000';

/** Strips spaces and returns the 13 digits, or `null` when the format is wrong. */
export function normalizeCnic(raw: string): string | null {
  const value = raw.replace(/\s+/g, '');
  if (PLAIN.test(value)) return value;
  if (DASHED.test(value)) return value.replace(/-/g, '');
  return null;
}

/** 13 digits → `12345-1234567-1`. */
export function formatCnic(digits: string): string {
  return PLAIN.test(digits)
    ? `${digits.slice(0, 5)}-${digits.slice(5, 12)}-${digits.slice(12)}`
    : digits;
}

/** Shows only the last four digits: `•••••-••••567-1`. */
export function maskCnic(raw: string): string {
  // Already masked by the server (read-only viewers): shown as received.
  if (raw.includes('•')) return raw;
  const digits = normalizeCnic(raw);
  if (!digits) return '';
  return `•••••-••••${digits.slice(9, 12)}-${digits.slice(12)}`;
}

/**
 * A CNIC as organizers see it. A full stored CNIC (super admin) is shown in
 * full in the card layout `12345-1234567-1`; a value the server already masked
 * (read-only viewers) is shown as received; an empty one is "N/A". The dashed
 * text also keeps spreadsheets from turning it into a number.
 */
export function displayCnic(raw: string | null | undefined): string {
  const value = (raw ?? '').trim();
  if (!value) return 'N/A';
  if (value.includes('•')) return value;
  const digits = normalizeCnic(value);
  return digits ? formatCnic(digits) : value;
}

export function isSyntheticCnic(digits: string): boolean {
  return digits.startsWith(SYNTHETIC_CNIC_PREFIX);
}
