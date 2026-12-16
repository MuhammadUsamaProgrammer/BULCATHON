import { AFFILIATION_LABELS } from '../feeDisplay';
import { displayCnic } from '../registration/cnic';
import type { RegistrationRecord, SocialEntitlement } from '../registration/types';
import { djNightGuestList, djNightGuests } from '../registration/djTickets';
import { paymentReference } from '../registration/sender';
import { REGISTRATION_STATUS_LABELS } from '../registration/types';
import type { Competition } from '../types';
import { type CsvColumn, toCsv } from './csv';
import { type CompetitionFilter, matchesDjTicketFilter } from './registrations';

/** A competition, DJ Night tickets only, the DJ Night guest list, or all. */
export type ExportScope = CompetitionFilter | 'dj-night';

/** Registrations whose fee includes or buys a DJ Night ticket. */
export function holdsDjTicket(record: RegistrationRecord): boolean {
  return matchesDjTicketFilter(record, 'with');
}

export function matchesExportScope(record: RegistrationRecord, scope: ExportScope): boolean {
  if (scope === 'all') return true;
  // Guest list: admission only for verified (confirmed) registrations.
  if (scope === 'dj-night') return holdsDjTicket(record) && record.status === 'confirmed';
  if (scope === 'social') return record.mode === 'social_only';
  return record.competitionId === scope;
}

/** How a registration holds a DJ Night ticket, for lists and exports. */
export const DJ_TICKET_LABELS: Record<SocialEntitlement, string> = {
  none: 'No',
  included: 'Included',
  included_coverage_unresolved: 'Included',
  addon: 'Add-on',
  standalone: 'Standalone ticket',
};

/** "2026-12-01 14:12" in Asia/Karachi. */
export function formatPktTimestamp(iso: string): string {
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Asia/Karachi',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).formatToParts(new Date(iso));
  const get = (type: string) => parts.find((part) => part.type === type)?.value ?? '';
  return `${get('year')}-${get('month')}-${get('day')} ${get('hour')}:${get('minute')}`;
}

const has = (competition: Competition | null, key: string) =>
  competition?.extraFields.some((field) => field.key === key) ?? false;

/** Every teammate's CNIC as `name | CNIC`, in member order ("N/A" when none). */
const memberCnicsColumn: CsvColumn<RegistrationRecord> = {
  header: 'Member CNICs (name | CNIC)',
  value: (r) => r.team?.members.map((m) => `${m.name} | ${displayCnic(m.cnic)}`).join('; ') ?? '',
};

/**
 * Columns for an export (super admin only: viewers cannot export). Each
 * competition list includes only the fields that competition collects. Full
 * CNICs are included for identity checks at the event, written as
 * `12345-1234567-1` so spreadsheets keep them as text. Payment screenshots and
 * pitch files are never exported; payments are identified by sender details
 * with the account masked (or the transaction ID on legacy records).
 */
export function exportColumns(competition: Competition | null): CsvColumn<RegistrationRecord>[] {
  const columns: CsvColumn<RegistrationRecord>[] = [
    { header: 'Registration ID', value: (r) => r.id },
    { header: 'Status', value: (r) => REGISTRATION_STATUS_LABELS[r.status] },
    { header: 'Submitted (PKT)', value: (r) => formatPktTimestamp(r.createdAt) },
    { header: 'Affiliation', value: (r) => AFFILIATION_LABELS[r.affiliation] },
    {
      header: competition?.entry.kind === 'team' ? 'Captain name' : 'Full name',
      value: (r) => r.participant.fullName,
    },
    { header: 'Email', value: (r) => r.participant.email },
    { header: 'WhatsApp', value: (r) => r.participant.phone },
    { header: 'University', value: (r) => r.participant.university },
    { header: 'Department / program', value: (r) => r.participant.department },
    { header: 'Semester', value: (r) => r.participant.semester },
    { header: 'Enrollment number', value: (r) => r.participant.enrollmentNumber },
    { header: 'CNIC', value: (r) => displayCnic(r.participant.cnic) },
  ];

  if (competition === null) {
    columns.push(
      {
        header: 'Registration type',
        value: (r) => (r.mode === 'social_only' ? 'DJ Night ticket only' : 'Competition entry'),
      },
      { header: 'Competition', value: (r) => r.competitionId ?? '' },
      memberCnicsColumn,
    );
  }

  if (competition?.entry.kind === 'team') {
    const pubg = has(competition, 'inGameId');
    const pitch = has(competition, 'startupDescription');
    if (has(competition, 'teamName')) {
      columns.push({
        header: `${competition.entry.unitNoun === 'squad' ? 'Squad' : 'Team'} name`,
        value: (r) => r.team?.teamName,
      });
    }
    columns.push(
      { header: 'Team size', value: (r) => (r.team ? r.team.members.length + 1 : 1) },
      {
        header: 'Other members (name | WhatsApp | university)',
        value: (r) =>
          r.team?.members.map((m) => `${m.name} | ${m.phone} | ${m.university}`).join('; ') ?? '',
      },
      memberCnicsColumn,
    );
    if (pubg) {
      columns.push(
        { header: 'Captain in-game ID', value: (r) => r.team?.captainInGameId },
        {
          header: 'Member in-game IDs',
          value: (r) => r.team?.members.map((m) => m.inGameId || '(none)').join('; '),
        },
      );
    } else {
      columns.push({
        header: 'Member emails',
        value: (r) => r.team?.members.map((m) => m.email).join('; '),
      });
    }
    if (pitch) {
      columns.push(
        { header: 'Startup / idea', value: (r) => r.team?.startupName },
        { header: 'Description', value: (r) => r.team?.startupDescription },
        { header: 'Prototype link', value: (r) => r.team?.prototypeLink },
        { header: 'Pitch deck file', value: (r) => r.pitch?.deck.name },
        {
          header: 'Product visuals',
          value: (r) => r.pitch?.visuals.map((file) => file.name).join('; '),
        },
      );
    }
  }

  if (has(competition, 'gamingHandle')) {
    columns.push({ header: 'In-game handle', value: (r) => r.extras.gamingHandle });
  }
  if (has(competition, 'munExperience')) {
    columns.push(
      { header: 'Prior MUN experience', value: (r) => r.extras.munExperience },
      { header: 'Portfolio preference', value: (r) => r.extras.munPortfolioPreference },
    );
  }

  columns.push(
    { header: 'DJ Night ticket (registrant)', value: (r) => DJ_TICKET_LABELS[r.socialEntitlement] },
    {
      header: 'DJ Night attendees',
      value: (r) =>
        djNightGuests(r)
          .map((guest) => guest.name)
          .join('; '),
    },
    {
      header: 'Subtotal (PKR)',
      value: (r) => r.quote.discount?.subtotal ?? r.quote.total,
    },
    { header: 'Discount code', value: (r) => r.quote.discount?.code ?? '' },
    { header: 'Discount (PKR)', value: (r) => r.quote.discount?.discount ?? 0 },
    { header: 'Amount due (PKR)', value: (r) => r.quote.total },
    // Sender name and transaction ID (admin-only export).
    { header: 'Paid from', value: (r) => paymentReference(r.payment) },
  );
  return columns;
}

export function exportRegistrationsCsv(
  records: RegistrationRecord[],
  competition: Competition | null,
): string {
  return toCsv(records, exportColumns(competition));
}

const DJ_KIND_LABELS = { included: 'Included', addon: 'Add-on', standalone: 'DJ Night only' };

/**
 * The DJ Night guest list: one row per admitted person, without duplicates,
 * from confirmed (payment-verified) registrations only, with each guest's CNIC.
 */
export function exportDjNightGuestsCsv(records: RegistrationRecord[]): {
  csv: string;
  rowCount: number;
} {
  const guests = djNightGuestList(records);
  return {
    csv: toCsv(guests, [
      { header: 'Name', value: (g) => g.name },
      { header: 'Email', value: (g) => g.email },
      { header: 'WhatsApp', value: (g) => g.phone },
      { header: 'CNIC', value: (g) => displayCnic(g.cnic) },
      { header: 'Role', value: (g) => (g.role === 'registrant' ? 'Registrant' : 'Team member') },
      { header: 'Ticket', value: (g) => DJ_KIND_LABELS[g.ticket] },
      { header: 'Registration ID', value: (g) => g.registrationId },
      { header: 'Competition', value: (g) => g.competitionId ?? 'DJ Night only' },
    ]),
    rowCount: guests.length,
  };
}

export function exportFileName(scope: string, now: Date): string {
  const stamp = formatPktTimestamp(now.toISOString()).replace(/[: ]/g, '-');
  return `bulcathon-2026-${scope}-${stamp}.csv`;
}
