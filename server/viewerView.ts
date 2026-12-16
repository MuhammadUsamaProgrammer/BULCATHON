import { maskCnic } from '@/domain/registration/cnic';
import { djNightGuestList } from '@/domain/registration/djTickets';
import type {
  ParticipantDetails,
  RegistrationRecord,
  TeamMemberInput,
} from '@/domain/registration/types';

/**
 * What a read-only viewer receives. Records are rebuilt field by field (a
 * whitelist), so a field added later is withheld until it is listed here.
 * Contact details, ID numbers and payment details are masked on the server;
 * screenshots and ID files are never described.
 */
const HIDDEN = '•••';

export function maskEmail(email: string): string {
  const at = email.lastIndexOf('@');
  if (at < 1) return email ? HIDDEN : '';
  const local = email.slice(0, at);
  return `${local.slice(0, local.length > 3 ? 2 : 1)}${HIDDEN}@${email.slice(at + 1)}`;
}

export function maskPhone(phone: string): string {
  const digits = phone.replace(/\D/g, '');
  if (!digits) return '';
  return digits.length > 4 ? `${HIDDEN} ${HIDDEN}${digits.slice(-3)}` : HIDDEN;
}

/** Keeps only the last `keep` characters. */
export function maskTail(value: string, keep: number): string {
  const text = value.trim();
  if (!text) return '';
  return text.length > keep * 2 ? `${HIDDEN}${text.slice(-keep)}` : HIDDEN;
}

function maskName(name: string): string {
  const text = name.trim();
  return text ? `${text.charAt(0)}${HIDDEN}` : '';
}

function viewerParticipant(p: ParticipantDetails): ParticipantDetails {
  return {
    fullName: p.fullName,
    email: maskEmail(p.email),
    phone: maskPhone(p.phone),
    university: p.university,
    department: p.department,
    semester: p.semester,
    enrollmentNumber: maskTail(p.enrollmentNumber, 3),
    cnic: p.cnic ? maskCnic(p.cnic) : '',
  };
}

function viewerMember(m: TeamMemberInput): TeamMemberInput {
  return {
    name: m.name,
    email: maskEmail(m.email),
    phone: maskPhone(m.phone),
    university: m.university,
    affiliation: m.affiliation,
    inGameId: m.inGameId,
    cnic: m.cnic ? maskCnic(m.cnic) : '',
    ...(m.djNight === undefined ? {} : { djNight: m.djNight }),
  };
}

export function viewerRecord(record: RegistrationRecord): RegistrationRecord {
  const { sender, transactionId } = record.payment;
  return {
    id: record.id,
    createdAt: record.createdAt,
    mode: record.mode,
    affiliation: record.affiliation,
    competitionId: record.competitionId,
    participant: viewerParticipant(record.participant),
    studentIdFile: null,
    team: record.team && {
      teamName: record.team.teamName,
      members: record.team.members.map(viewerMember),
      captainInGameId: record.team.captainInGameId,
      startupName: record.team.startupName,
      startupDescription: record.team.startupDescription,
      prototypeLink: record.team.prototypeLink,
    },
    pitch: record.pitch,
    extras: record.extras,
    socialEntitlement: record.socialEntitlement,
    quote: record.quote,
    payment: {
      sender: sender && {
        senderName: maskName(sender.senderName),
        transactionId: maskTail(sender.transactionId, 4),
      },
      transactionId: transactionId && maskTail(transactionId, 4),
      screenshot: { name: 'Hidden', size: 0, type: 'hidden' },
    },
    status: record.status,
    history: record.history,
    isDemo: record.isDemo,
    ...(record.isTest ? { isTest: true } : {}),
  };
}

export type GuestListEntry = ReturnType<typeof djNightGuestList>[number];

/**
 * The DJ Night guest list, de-duplicated on the full records first so masked
 * values can never merge two people; masked afterwards for viewers.
 */
export function guestList(records: RegistrationRecord[], masked: boolean): GuestListEntry[] {
  const list = djNightGuestList(records);
  return masked
    ? list.map((guest) => ({
        ...guest,
        email: maskEmail(guest.email),
        phone: maskPhone(guest.phone),
        cnic: guest.cnic ? maskCnic(guest.cnic) : '',
      }))
    : list;
}
