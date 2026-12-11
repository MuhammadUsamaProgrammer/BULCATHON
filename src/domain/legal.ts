/**
 * Legal documents (Privacy Policy, Terms & Conditions) as structured content.
 *
 * Text may contain `{{tokens}}` (resolved against event content), links as
 * `[label](href)` and inline code as `` `code` ``. Anything the organizers have
 * not decided yet is a `pending` block tied to a decision id, so a document
 * cannot be marked approved while an open decision remains in it.
 */

/** Open organizer decisions behind the legal pages (mirrored in DECISIONS.md). */
export type LegalDecisionId =
  | 'L1'
  | 'L2'
  | 'L3'
  | 'L4'
  | 'L5'
  | 'L6'
  | 'L7'
  | 'L8'
  | 'L9'
  | 'L10'
  | 'L11'
  | 'L12'
  | 'L13'
  | 'L14'
  | 'L15'
  | 'L16';

export interface LegalListItem {
  /** Optional short label shown above the item's text. */
  term?: string;
  text: string;
}

export type LegalBlock =
  | { kind: 'paragraph'; text: string }
  | { kind: 'subheading'; text: string }
  | { kind: 'list'; items: (string | LegalListItem)[] }
  /** A decision the organizers still have to make; shown as "To be confirmed". */
  | { kind: 'pending'; decision: LegalDecisionId; text: string }
  /** The privacy contact: the event email when published, otherwise pending. */
  | { kind: 'contact'; decision: LegalDecisionId; pendingText: string };

/**
 * When a section applies: `now` describes the preview as it runs today,
 * `planned` describes production once real registration opens.
 */
export type LegalScope = 'now' | 'planned';

export const LEGAL_SCOPE_LABELS: Record<LegalScope, string> = {
  now: 'Applies now',
  planned: 'When registration opens',
};

export interface LegalSection {
  /** Stable anchor, e.g. `/privacy#google-user-data`. */
  id: string;
  title: string;
  scope?: LegalScope;
  blocks: LegalBlock[];
}

export interface LegalDocument {
  id: 'privacy' | 'terms';
  title: string;
  summary: string;
  /** A draft shows a notice; approval needs an effective date and no open decisions. */
  status: 'draft' | 'approved';
  /** ISO date (YYYY-MM-DD) the current text was prepared. */
  preparedOn: string;
  /** ISO date (YYYY-MM-DD) the approved text takes effect. */
  effectiveDate: string | null;
  sections: LegalSection[];
}

export interface PendingDecision {
  sectionId: string;
  decision: LegalDecisionId;
  text: string;
}

/**
 * Open decisions shown in a document. The contact block counts as pending
 * until an event email is published.
 */
export function listPendingDecisions(
  document: LegalDocument,
  options: { contactEmail: string | null },
): PendingDecision[] {
  return document.sections.flatMap((section) =>
    section.blocks.flatMap((block): PendingDecision[] => {
      if (block.kind === 'pending') {
        return [{ sectionId: section.id, decision: block.decision, text: block.text }];
      }
      if (block.kind === 'contact' && !options.contactEmail) {
        return [{ sectionId: section.id, decision: block.decision, text: block.pendingText }];
      }
      return [];
    }),
  );
}

const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;
const ANCHOR = /^[a-z][a-z0-9-]*$/;

/** Structural problems that must be fixed before a document is published. */
export function legalDocumentProblems(
  document: LegalDocument,
  options: { contactEmail: string | null },
): string[] {
  const problems: string[] = [];
  if (!ISO_DATE.test(document.preparedOn)) problems.push('preparedOn must be YYYY-MM-DD.');
  if (document.effectiveDate !== null && !ISO_DATE.test(document.effectiveDate)) {
    problems.push('effectiveDate must be YYYY-MM-DD.');
  }
  const ids = new Set<string>();
  for (const section of document.sections) {
    if (!ANCHOR.test(section.id))
      problems.push(`Section id "${section.id}" is not a valid anchor.`);
    if (ids.has(section.id)) problems.push(`Section id "${section.id}" is repeated.`);
    ids.add(section.id);
    if (section.blocks.length === 0) problems.push(`Section "${section.id}" is empty.`);
  }
  if (document.status === 'approved') {
    if (!document.effectiveDate) problems.push('An approved document needs an effective date.');
    const pending = listPendingDecisions(document, options);
    if (pending.length > 0) {
      problems.push(
        `An approved document cannot contain open decisions (${[...new Set(pending.map((item) => item.decision))].join(', ')}).`,
      );
    }
  }
  return problems;
}

/** "12 December 2026" for an ISO date, independent of the viewer's time zone. */
export function formatLegalDate(isoDate: string): string {
  return new Intl.DateTimeFormat('en-GB', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(new Date(`${isoDate}T00:00:00Z`));
}
