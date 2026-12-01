const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

/** Lower-cases and trims an email; returns `null` when it is not a valid address. */
export function normalizeEmail(raw: string): string | null {
  const value = raw.trim().toLowerCase();
  return EMAIL_PATTERN.test(value) ? value : null;
}

/**
 * Normalizes a WhatsApp phone number to E.164 (`+923001234567`).
 *
 * Accepts Pakistani mobile numbers in local (`0300 1234567`), national
 * (`3001234567`), country-code (`923001234567`, `+92 300 1234567`) and
 * international-prefix (`0092…`) forms, plus other international numbers
 * written with `+` or `00`. Returns `null` for anything else.
 */
export function normalizePhone(raw: string): string | null {
  const compact = raw.trim().replace(/[\s\-().]/g, '');
  let digits: string;

  if (/^\+\d+$/.test(compact)) digits = compact.slice(1);
  else if (/^00\d+$/.test(compact)) digits = compact.slice(2);
  else if (/^03\d{9}$/.test(compact)) digits = `92${compact.slice(1)}`;
  else if (/^3\d{9}$/.test(compact)) digits = `92${compact}`;
  else if (/^92\d{10}$/.test(compact)) digits = compact;
  else return null;

  if (digits.startsWith('92')) {
    // Pakistani WhatsApp numbers are mobile numbers: +92 3XX XXXXXXX.
    return /^923\d{9}$/.test(digits) ? `+${digits}` : null;
  }
  return /^[1-9]\d{7,14}$/.test(digits) ? `+${digits}` : null;
}

export interface PersonIdentity {
  /** Human label for messages, e.g. "You" or "Member 2". */
  label: string;
  email: string | null;
  phone: string | null;
}

/** Builds a normalized identity; invalid values become `null`. */
export function toIdentity(label: string, email: string, phone: string): PersonIdentity {
  return { label, email: normalizeEmail(email), phone: normalizePhone(phone) };
}
