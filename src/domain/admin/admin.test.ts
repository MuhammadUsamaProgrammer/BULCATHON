import { describe, expect, it } from 'vitest';
import { DEMO_REGISTRATIONS } from '@/data/demoFixtures';
import { eventContent } from '@/data/eventContent';
import { member, participant, record, team } from '@/tests/registrationFactory';
import type { Competition, CompetitionId } from '../types';
import { UTF8_BOM } from './csv';
import {
  exportColumns,
  exportDjNightGuestsCsv,
  exportRegistrationsCsv,
  formatPktTimestamp,
  holdsDjTicket,
  matchesExportScope,
} from './export';
import { countByStatus, DEFAULT_QUERY, queryRegistrations } from './registrations';
import {
  applySettingsUpdate,
  isoToKarachiLocal,
  karachiLocalToIso,
  settingsFromContent,
  validateSettingsUpdate,
} from './settings';

/** Minimal RFC 4180 reader: header → value for every data row. */
function readCsv(csv: string): Record<string, string>[] {
  const rows: string[][] = [];
  let row: string[] = [];
  let field = '';
  let quoted = false;
  const text = csv.slice(UTF8_BOM.length);
  for (let i = 0; i < text.length; i += 1) {
    const char = text[i];
    if (quoted) {
      if (char === '"' && text[i + 1] === '"') {
        field += '"';
        i += 1;
      } else if (char === '"') quoted = false;
      else field += char;
    } else if (char === '"') quoted = true;
    else if (char === ',') {
      row.push(field);
      field = '';
    } else if (char === '\r' && text[i + 1] === '\n') {
      row.push(field);
      rows.push(row);
      row = [];
      field = '';
      i += 1;
    } else field += char;
  }
  const [header = [], ...data] = rows;
  return data.map((cells) => Object.fromEntries(header.map((name, i) => [name, cells[i] ?? ''])));
}

const competition = (id: CompetitionId) =>
  eventContent.competitions.find((c) => c.id === id) as Competition;

describe('queryRegistrations', () => {
  it('filters by competition, social-only and status', () => {
    expect(
      queryRegistrations(DEMO_REGISTRATIONS, { ...DEFAULT_QUERY, competition: 'ctf' }).total,
    ).toBe(2);
    expect(
      queryRegistrations(DEMO_REGISTRATIONS, { ...DEFAULT_QUERY, competition: 'social' }).total,
    ).toBe(1);
    expect(
      queryRegistrations(DEMO_REGISTRATIONS, {
        ...DEFAULT_QUERY,
        status: 'pending_verification',
      }).items.map((r) => r.status),
    ).toEqual(['pending_verification', 'pending_verification', 'pending_verification']);
  });

  it('searches by ID, name, email, phone and team member', () => {
    const search = (term: string) =>
      queryRegistrations(DEMO_REGISTRATIONS, { ...DEFAULT_QUERY, search: term }).items.map(
        (r) => r.id,
      );
    expect(search('h3vn6zje')).toEqual(['DEMO-BULC-H3VN6ZJE']);
    expect(search('Participant 02')).toEqual(['DEMO-BULC-R4TW8PNC']);
    expect(search('DEMO.PARTICIPANT10@')).toEqual(['DEMO-BULC-W9DK3RFY']);
    expect(search('0300 0000003')).toEqual(['DEMO-BULC-H3VN6ZJE']);
    expect(search('Demo Player 6')).toEqual(['DEMO-BULC-M8PX2KQD']);
  });

  it('sorts and paginates', () => {
    const page1 = queryRegistrations(DEMO_REGISTRATIONS, {
      ...DEFAULT_QUERY,
      sort: 'oldest',
      pageSize: 4,
    });
    expect(page1).toMatchObject({ total: 6, page: 1, pageCount: 2 });
    expect(page1.items[0]?.id).toBe('DEMO-BULC-7KQ2M9XA');
    const page2 = queryRegistrations(DEMO_REGISTRATIONS, {
      ...DEFAULT_QUERY,
      sort: 'oldest',
      pageSize: 4,
      page: 9,
    });
    expect(page2.page).toBe(2);
    expect(page2.items).toHaveLength(2);
    expect(
      queryRegistrations(DEMO_REGISTRATIONS, { ...DEFAULT_QUERY, sort: 'amount' }).items[0]?.quote
        .total,
    ).toBe(2500);
  });

  it('returns an empty page for no matches', () => {
    expect(queryRegistrations(DEMO_REGISTRATIONS, { ...DEFAULT_QUERY, search: 'nobody' })).toEqual({
      items: [],
      total: 0,
      page: 1,
      pageCount: 1,
    });
  });

  it('counts statuses', () => {
    expect(countByStatus(DEMO_REGISTRATIONS)).toEqual({
      total: 6,
      pending_verification: 3,
      confirmed: 2,
      rejected: 1,
    });
  });
});

describe('exports', () => {
  it('formats timestamps in Asia/Karachi', () => {
    expect(formatPktTimestamp('2026-12-01T09:12:00.000Z')).toBe('2026-12-01 14:12');
  });

  it('includes only the columns a competition needs', () => {
    const headers = (id: CompetitionId | null) =>
      exportColumns(id ? competition(id) : null).map((c) => c.header);
    expect(headers('pubg-mobile')).toContain('Member in-game IDs');
    expect(headers('pubg-mobile')).not.toContain('Startup / idea');
    expect(headers('launchpad-live')).toContain('Startup / idea');
    expect(headers('launchpad-live')).not.toContain('Member in-game IDs');
    expect(headers('chess')).toContain('In-game handle');
    expect(headers('mun')).toContain('Prior MUN experience');
    expect(headers('ctf')).not.toContain('Team name');
    expect(headers(null)).toContain('Competition');
    for (const header of headers('pubg-mobile')) {
      expect(header).not.toMatch(/screenshot|image|file/i);
    }
  });

  it('escapes hostile values and keeps the CSV well-formed', () => {
    const hostile = record({
      competitionId: 'ctf',
      participant: {
        fullName: '=HYPERLINK("http://example.com","x")',
        email: 'a@example.com',
        phone: '+92 300 1111111',
        university: 'Uni, Lahore',
        department: 'CS',
        cnic: '',
        semester: '5',
        enrollmentNumber: '',
      },
    });
    const csv = exportRegistrationsCsv([hostile], competition('ctf'));
    const [, row] = csv.slice(UTF8_BOM.length).split('\r\n');
    expect(row).toContain(`"'=HYPERLINK(""http://example.com"",""x"")"`);
    expect(row).toContain(`'+92 300 1111111`);
    expect(row).toContain('"Uni, Lahore"');
  });
});

describe('settings', () => {
  it('converts between Asia/Karachi local time and ISO', () => {
    expect(karachiLocalToIso('2026-12-10T23:59')).toBe('2026-12-10T23:59:00+05:00');
    expect(karachiLocalToIso('not a date')).toBeNull();
    expect(isoToKarachiLocal('2026-12-10T18:59:00Z')).toBe('2026-12-10T23:59');
    expect(isoToKarachiLocal(null)).toBe('');
  });

  it('never allows a cap below existing holds', () => {
    const update = settingsFromContent(eventContent);
    update.competitions.ctf = { registrationOpen: true, cap: 5 };
    expect(validateSettingsUpdate(eventContent, update, (id) => (id === 'ctf' ? 7 : 0))).toEqual({
      'cap.ctf': '7 entries already hold seats; the cap cannot be lower.',
    });
    update.competitions.ctf = { registrationOpen: true, cap: 7 };
    expect(validateSettingsUpdate(eventContent, update, () => 7)).toEqual({});
    update.competitions.ctf = { registrationOpen: true, cap: 0 };
    expect(validateSettingsUpdate(eventContent, update, () => 0)).toHaveProperty(['cap.ctf']);
  });

  it('applies settings without changing the fee config version', () => {
    const update = settingsFromContent(eventContent);
    update.globalOpen = false;
    update.deadline = '2026-12-10T23:59:00+05:00';
    update.competitions.chess = { registrationOpen: false, cap: 32 };
    const next = applySettingsUpdate(eventContent, update);
    expect(next.registration).toMatchObject({
      globalOpen: false,
      deadline: '2026-12-10T23:59:00+05:00',
      configVersion: 1,
    });
    const chess = next.competitions.find((c) => c.id === 'chess');
    expect(chess?.registrationOpen).toBe(false);
    expect(chess?.capacity.cap).toBe(32);
    expect(eventContent.registration.configVersion).toBe(1);
  });
});

describe('DJ Night and discount views', () => {
  const withTicket = DEMO_REGISTRATIONS.filter((r) => r.socialEntitlement !== 'none');

  it('filters by DJ Night ticket', () => {
    expect(withTicket.length).toBeGreaterThan(0);
    const has = queryRegistrations(DEMO_REGISTRATIONS, {
      ...DEFAULT_QUERY,
      djTicket: 'with',
      pageSize: 50,
    });
    expect(has.total).toBe(withTicket.length);
    expect(has.items.every((r) => r.socialEntitlement !== 'none')).toBe(true);
    const none = queryRegistrations(DEMO_REGISTRATIONS, { ...DEFAULT_QUERY, djTicket: 'without' });
    expect(none.total).toBe(DEMO_REGISTRATIONS.length - withTicket.length);
  });

  it('scopes exports: DJ-only tickets, verified DJ Night guests, or a competition', () => {
    const count = (scope: Parameters<typeof matchesExportScope>[1]) =>
      DEMO_REGISTRATIONS.filter((r) => matchesExportScope(r, scope)).length;
    // The guest list admits verified (confirmed) registrations only.
    expect(count('dj-night')).toBe(withTicket.filter((r) => r.status === 'confirmed').length);
    expect(count('social')).toBe(DEMO_REGISTRATIONS.filter((r) => r.mode === 'social_only').length);
    expect(count('all')).toBe(DEMO_REGISTRATIONS.length);
    expect(DEMO_REGISTRATIONS.filter(holdsDjTicket)).toEqual(withTicket);
  });

  const discounted = record({
    competitionId: 'ctf',
    quote: {
      ...record().quote,
      lines: [
        { kind: 'entry', label: 'CTF', amount: 300 },
        { kind: 'discount', label: 'Discount code DEMO-10OFF (10%)', amount: -30 },
      ],
      total: 270,
      discount: {
        code: 'DEMO-10OFF',
        type: 'percentage',
        value: 10,
        components: 'both',
        eligibleSubtotal: 300,
        subtotal: 300,
        discount: 30,
      },
    },
  });

  it('finds registrations by the exact discount code', () => {
    const records = [discounted, record({ competitionId: 'ctf' })];
    expect(queryRegistrations(records, { ...DEFAULT_QUERY, search: 'demo-10off' }).items).toEqual([
      discounted,
    ]);
  });

  it('exports the subtotal, discount code and discount next to the amount', () => {
    const headers = exportColumns(null).map((c) => c.header);
    expect(headers).toEqual(
      expect.arrayContaining([
        'Registration type',
        'Subtotal (PKR)',
        'Discount code',
        'Discount (PKR)',
        'Amount due (PKR)',
      ]),
    );
    const csv = exportRegistrationsCsv([discounted], competition('ctf'));
    const [header, row] = csv.slice(UTF8_BOM.length).split('\r\n');
    const cells = Object.fromEntries(
      (header ?? '').split(',').map((name, index) => [name, row?.split(',')[index]]),
    );
    expect(cells).toMatchObject({
      'Subtotal (PKR)': '300',
      'Discount code': 'DEMO-10OFF',
      'Discount (PKR)': '30',
      'Amount due (PKR)': '270',
    });
  });

  it('exports the full CNIC of the registrant and every team member', () => {
    const teamEntry = record({
      competitionId: 'launchpad-live',
      participant: participant({ cnic: '3520212345671' }),
      team: {
        ...team(2),
        members: [member(2, { cnic: '0000012345678' }), member(3, { cnic: '' })],
      },
    });
    for (const scope of [competition('launchpad-live'), null]) {
      const [row] = readCsv(exportRegistrationsCsv([teamEntry], scope));
      expect(row).toMatchObject({
        CNIC: '35202-1234567-1',
        'Member CNICs (name | CNIC)': 'Member 2 | 00000-1234567-8; Member 3 | N/A',
      });
    }
    // Columns already there stay.
    const headers = exportColumns(competition('launchpad-live')).map((c) => c.header);
    expect(headers).toEqual(
      expect.arrayContaining(['Other members (name | WhatsApp | university)', 'Member emails']),
    );
    const [solo] = readCsv(exportRegistrationsCsv([record()], competition('ctf')));
    expect(solo?.CNIC).toBe('N/A');
  });

  it('exports each DJ Night guest with their CNIC, verified registrations only', () => {
    const confirmed = record({
      id: 'BULC-CNICTEST',
      status: 'confirmed',
      participant: participant({ cnic: '3520212345671' }),
      socialEntitlement: 'addon',
      team: {
        ...team(1),
        members: [member(2, { cnic: '35202-7654321-3', djNight: true })],
      },
    });
    const pending = record({
      id: 'BULC-PENDING1',
      status: 'pending_verification',
      participant: participant({ email: 'other@example.com', phone: '0300 9999999' }),
      socialEntitlement: 'standalone',
    });
    const { csv, rowCount } = exportDjNightGuestsCsv([confirmed, pending]);
    const rows = readCsv(csv);
    expect(rowCount).toBe(2);
    expect(rows.map((row) => [row.Name, row.CNIC])).toEqual([
      ['Test Participant', '35202-1234567-1'],
      ['Member 2', '35202-7654321-3'],
    ]);
  });

  it('keeps legacy records without a discount exportable', () => {
    const csv = exportRegistrationsCsv(DEMO_REGISTRATIONS, null);
    expect(csv.trim().split('\r\n')).toHaveLength(DEMO_REGISTRATIONS.length + 1);
  });
});
