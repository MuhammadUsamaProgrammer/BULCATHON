import { describe, expect, it } from 'vitest';
import {
  addDays,
  formatLegalDate,
  legalDocumentProblems,
  listPendingItems,
  visibleSections,
  type LegalDocument,
} from './legal';

function doc(overrides: Partial<LegalDocument> = {}): LegalDocument {
  return {
    id: 'privacy',
    title: 'Privacy Policy',
    summary: 'Summary',
    status: 'confirmed',
    lastUpdated: '2026-12-12',
    effectiveDate: null,
    sections: [
      { id: 'about', title: 'About', blocks: [{ kind: 'paragraph', text: 'Text.' }] },
      {
        id: 'preview',
        title: 'Preview',
        scope: 'preview',
        blocks: [{ kind: 'paragraph', text: 'Demo.' }],
      },
      {
        id: 'refunds',
        title: 'Refunds',
        scope: 'live',
        // No item is open at launch; the type is cast so the mechanism stays tested.
        blocks: [{ kind: 'pending', item: 'V5' as never, text: 'Refund procedure.' }],
      },
    ],
    ...overrides,
  };
}

describe('legal documents', () => {
  it('lists pending blocks with their open item', () => {
    expect(listPendingItems(doc())).toEqual([
      { sectionId: 'refunds', item: 'V5', text: 'Refund procedure.' },
    ]);
  });

  it('hides preview-only sections once the site is live', () => {
    expect(visibleSections(doc(), false).map((s) => s.id)).toEqual(['about', 'preview', 'refunds']);
    expect(visibleSections(doc(), true).map((s) => s.id)).toEqual(['about', 'refunds']);
  });

  it('accepts a confirmed document with open items', () => {
    expect(legalDocumentProblems(doc())).toEqual([]);
  });

  it('refuses to approve a document with open items or no effective date', () => {
    const problems = legalDocumentProblems(doc({ status: 'approved' }));
    expect(problems).toContain('An approved document needs an effective date.');
    expect(problems).toContain('An approved document cannot contain open items (V5).');
  });

  it('approves a complete document', () => {
    const complete = doc({
      status: 'approved',
      effectiveDate: '2026-12-15',
      sections: [{ id: 'about', title: 'About', blocks: [{ kind: 'paragraph', text: 'Text.' }] }],
    });
    expect(legalDocumentProblems(complete)).toEqual([]);
  });

  it('reports invalid dates, anchors, repeated and empty sections', () => {
    const problems = legalDocumentProblems(
      doc({
        lastUpdated: '12/12/2026',
        effectiveDate: 'soon',
        sections: [
          { id: 'About Us', title: 'About', blocks: [{ kind: 'paragraph', text: 'x' }] },
          { id: 'faq', title: 'One', blocks: [{ kind: 'paragraph', text: 'x' }] },
          { id: 'faq', title: 'Two', blocks: [] },
        ],
      }),
    );
    expect(problems).toEqual([
      'lastUpdated must be YYYY-MM-DD.',
      'effectiveDate must be YYYY-MM-DD.',
      'Section id "About Us" is not a valid anchor.',
      'Section id "faq" is repeated.',
      'Section "faq" is empty.',
    ]);
  });

  it('formats and adds dates the same in every time zone', () => {
    expect(formatLegalDate('2026-12-12')).toBe('12 December 2026');
    expect(formatLegalDate('2027-01-01')).toBe('1 January 2027');
    expect(addDays('2026-12-16', 30)).toBe('2027-01-15');
  });
});
