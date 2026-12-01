import { describe, expect, it } from 'vitest';
import { normalizeEmail, normalizePhone } from './identity';

describe('normalizeEmail', () => {
  it('trims and lower-cases valid addresses', () => {
    expect(normalizeEmail('  Ali.Khan@Example.COM ')).toBe('ali.khan@example.com');
  });

  it.each(['', 'ali', 'ali@', '@example.com', 'ali@example', 'a b@example.com'])(
    'rejects %j',
    (value) => {
      expect(normalizeEmail(value)).toBeNull();
    },
  );
});

describe('normalizePhone', () => {
  it.each([
    '03001234567',
    '0300 1234567',
    '0300-123-4567',
    '3001234567',
    '923001234567',
    '+923001234567',
    '+92 300 1234567',
    '+92 (300) 123-4567',
    '00923001234567',
  ])('normalizes Pakistani mobile %j to E.164', (value) => {
    expect(normalizePhone(value)).toBe('+923001234567');
  });

  it('accepts international numbers written with + or 00', () => {
    expect(normalizePhone('+44 7911 123456')).toBe('+447911123456');
    expect(normalizePhone('00971501234567')).toBe('+971501234567');
  });

  it.each(['', '12345', '0300123456', '030012345678', '+92 42 1234567', 'phone', '+0123456789'])(
    'rejects %j',
    (value) => {
      expect(normalizePhone(value)).toBeNull();
    },
  );
});
