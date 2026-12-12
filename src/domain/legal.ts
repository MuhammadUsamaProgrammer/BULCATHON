/**
 * Legal documents (Privacy Policy, Terms & Conditions) as structured content.
 *
 * Text may contain `{{tokens}}` (resolved against event content), links as
 * `[label](href)` (site paths, https or mailto) and inline code as `` `code` ``.
 * Anything still undecided is a `pending` block tied to an open item, so a
 * document cannot be marked approved while one remains in it.
 */

/** Open items still shown on the legal pages (mirrored in DECISIONS.md); none remain. */
export type LegalOpenItemId = never;

export interface LegalListItem {
  /** Optional short label shown above the item's text. */
  term?: string;
  text: string;
}

export type LegalBlock =
  | { kind: 'paragraph'; text: string }
  | { kind: 'subheading'; text: string }
  | { kind: 'list'; items: (string | LegalListItem)[] }
  /** A point not yet decided; shown as "To be confirmed by the organizers". */
  | { kind: 'pending'; item: LegalOpenItemId; text: string };

/**
 * `preview` sections describe the demo and are shown only while the site runs
 * in demo mode; `live` sections describe real registration and carry a "When
 * registration opens" label in demo mode. Unscoped sections always apply.
 */
export type LegalScope = 'preview' | 'live';

export const LEGAL_SCOPE_LABELS: Record<LegalScope, string> = {
  preview: 'Applies now',
  live: 'When registration opens',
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
  /**
   * `draft`: decisions outstanding. `confirmed`: the organizers' policy
   * decisions are in, but no formal legal or university approval has been
   * given. `approved`: formally approved, with an effective date.
   */
  status: 'draft' | 'confirmed' | 'approved';
  /** ISO date (YYYY-MM-DD) of the current text. */
  lastUpdated: string;
  /** ISO date (YYYY-MM-DD) the approved text takes effect. */
  effectiveDate: string | null;
  sections: LegalSection[];
}

export interface PendingItem {
  sectionId: string;
  item: LegalOpenItemId;
  text: string;
}

/** Sections to show: preview-only sections disappear once the site is live. */
export function visibleSections(document: LegalDocument, live: boolean): LegalSection[] {
  return live
    ? document.sections.filter((section) => section.scope !== 'preview')
    : document.sections;
}

/** Points in a document that are still to be confirmed. */
export function listPendingItems(document: LegalDocument): PendingItem[] {
  return document.sections.flatMap((section) =>
    section.blocks.flatMap((block): PendingItem[] =>
      block.kind === 'pending'
        ? [{ sectionId: section.id, item: block.item, text: block.text }]
        : [],
    ),
  );
}

const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;
const ANCHOR = /^[a-z][a-z0-9-]*$/;

/** Structural problems that must be fixed before a document is published. */
export function legalDocumentProblems(document: LegalDocument): string[] {
  const problems: string[] = [];
  if (!ISO_DATE.test(document.lastUpdated)) problems.push('lastUpdated must be YYYY-MM-DD.');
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
    const pending = listPendingItems(document);
    if (pending.length > 0) {
      problems.push(
        `An approved document cannot contain open items (${[...new Set(pending.map((entry) => entry.item))].join(', ')}).`,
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

/** The calendar date `days` after an ISO date, as YYYY-MM-DD. */
export function addDays(isoDate: string, days: number): string {
  const date = new Date(`${isoDate}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}
