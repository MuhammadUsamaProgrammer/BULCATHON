// @vitest-environment node
import { describe, expect, it } from 'vitest';
import type { RegistrationRecord } from '@/domain/registration/types';
import { member, participant, record, team } from '@/tests/registrationFactory';
import { guestList, maskEmail, maskPhone, maskTail, viewerRecord } from './viewerView';

const full = (overrides: Partial<RegistrationRecord> = {}) =>
  record({
    participant: participant({
      email: 'ayesha.khan@example.com',
      phone: '0300 1234567',
      enrollmentNumber: '03-134231-001',
      cnic: '35202-1234567-1',
    }),
    team: {
      ...team(1),
      members: [member(2, { cnic: '35202-7654321-3', djNight: true })],
    },
    payment: {
      sender: { senderName: 'Ayesha Khan', transactionId: 'TXN-98765432', paidAmount: '900' },
      transactionId: null,
      screenshot: { name: 'BULC-ABCDEFGH-payment.png', size: 52_000, type: 'image/png' },
    },
    studentIdFile: { name: 'student-card.jpg', size: 10_000, type: 'image/jpeg' },
    ...overrides,
  });

describe('viewer view', () => {
  it('masks contact details, ID numbers and payment details', () => {
    const view = viewerRecord(full());
    expect(view.participant).toMatchObject({
      fullName: 'Test Participant',
      email: 'ay•••@example.com',
      phone: '••• •••567',
      enrollmentNumber: '•••001',
      cnic: '•••••-••••567-1',
    });
    expect(view.team?.members[0]).toMatchObject({
      name: 'Member 2',
      email: 'me•••@example.com',
      cnic: '•••••-••••321-3',
      djNight: true,
    });
    expect(view.payment).toEqual({
      sender: { senderName: 'A•••', transactionId: '•••5432' },
      transactionId: null,
      screenshot: { name: 'Hidden', size: 0, type: 'hidden' },
    });
    expect(view.studentIdFile).toBeNull();
  });

  it('never contains a full CNIC, email, phone, transaction ID or file name', () => {
    const text = JSON.stringify(viewerRecord(full()));
    for (const secret of [
      '35202-1234567-1',
      '3520212345671',
      '35202-7654321-3',
      'ayesha.khan@',
      '1234567',
      'TXN-98765432',
      'BULC-ABCDEFGH-payment.png',
      'student-card.jpg',
      'Ayesha Khan',
      'paidAmount',
    ]) {
      expect(text).not.toContain(secret);
    }
  });

  it('keeps what monitoring needs', () => {
    const source = full();
    const view = viewerRecord(source);
    expect(view).toMatchObject({
      id: source.id,
      status: source.status,
      competitionId: source.competitionId,
      quote: source.quote,
      history: source.history,
      socialEntitlement: source.socialEntitlement,
    });
    expect(view.team?.teamName).toBe(source.team?.teamName);
  });

  it('drops fields it does not know (whitelist)', () => {
    const view = viewerRecord({ ...full(), screenshotFileId: 'drive-id' } as RegistrationRecord);
    expect(JSON.stringify(view)).not.toContain('drive-id');
  });

  it('de-duplicates guests on full details before masking', () => {
    const confirmed = (id: string, email: string, phone: string) =>
      full({
        id,
        status: 'confirmed',
        mode: 'social_only',
        competitionId: null,
        socialEntitlement: 'standalone',
        team: null,
        participant: participant({ fullName: id, email, phone }),
      });
    // Same masked email and phone, different people: both stay on the list.
    const records = [
      confirmed('BULC-AAAAAAAA', 'ab1@example.com', '0300 1000567'),
      confirmed('BULC-BBBBBBBB', 'ab2@example.com', '0300 2000567'),
    ];
    const masked = guestList(records, true);
    expect(masked).toHaveLength(2);
    expect(masked.map((guest) => guest.email)).toEqual(['a•••@example.com', 'a•••@example.com']);
    expect(guestList(records, false)[0]?.email).toBe('ab1@example.com');
  });

  it('gives the super admin full guest CNICs and viewers masked ones', () => {
    const records = [full({ status: 'confirmed', socialEntitlement: 'addon' })];
    expect(guestList(records, false).map((guest) => guest.cnic)).toEqual([
      '35202-1234567-1',
      '35202-7654321-3',
    ]);
    const masked = guestList(records, true);
    expect(masked.map((guest) => guest.cnic)).toEqual(['•••••-••••567-1', '•••••-••••321-3']);
    const text = JSON.stringify(masked);
    for (const secret of ['35202-1234567-1', '3520212345671', '35202-7654321-3', '1234567']) {
      expect(text).not.toContain(secret);
    }
  });

  it('masks short and empty values safely', () => {
    expect(maskEmail('')).toBe('');
    expect(maskEmail('a@b.co')).toBe('a•••@b.co');
    expect(maskEmail('not-an-email')).toBe('•••');
    expect(maskPhone('')).toBe('');
    expect(maskPhone('123')).toBe('•••');
    expect(maskTail('', 4)).toBe('');
    expect(maskTail('ABC', 4)).toBe('•••');
  });
});
