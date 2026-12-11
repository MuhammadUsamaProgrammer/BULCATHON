import { describe, expect, it } from 'vitest';
import {
  formatLegalDate,
  legalDocumentProblems,
  listPendingDecisions,
  type LegalDocument,
} from './legal';

function doc(overrides: Partial<LegalDocument> = {}): LegalDocument {
  return {
    id: 'privacy',
    title: 'Privacy Policy',
    summary: 'Summary',
    status: 'draft',
    preparedOn: '2026-12-12',
    effectiveDate: null,
    sections: [
      { id: 'about', title: 'About', blocks: [{ kind: 'paragraph', text: 'Text.' }] },
      {
        id: 'retention',
        title: 'Retention',
        blocks: [{ kind: 'pending', decision: 'L3', text: 'Retention periods.' }],
      },
      {
        id: 'contact',
        title: 'Contact',
        blocks: [{ kind: 'contact', decision: 'L2', pendingText: 'Privacy contact.' }],
      },
    ],
    ...overrides,
  };
}

const noEmail = { contactEmail: null };

describe('legal documents', () => {
  it('lists pending blocks, and the contact block until an email is published', () => {
    expect(listPendingDecisions(doc(), noEmail)).toEqual([
      { sectionId: 'retention', decision: 'L3', text: 'Retention periods.' },
      { sectionId: 'contact', decision: 'L2', text: 'Privacy contact.' },
    ]);
    expect(
      listPendingDecisions(doc(), { contactEmail: 'privacy@example.com' }).map(
        (item) => item.decision,
      ),
    ).toEqual(['L3']);
  });

  it('accepts a draft with open decisions', () => {
    expect(legalDocumentProblems(doc(), noEmail)).toEqual([]);
  });

  it('refuses to approve a document with open decisions or no effective date', () => {
    const problems = legalDocumentProblems(doc({ status: 'approved' }), noEmail);
    expect(problems).toContain('An approved document needs an effective date.');
    expect(problems).toContain('An approved document cannot contain open decisions (L3, L2).');
  });

  it('approves a complete document', () => {
    const complete = doc({
      status: 'approved',
      effectiveDate: '2026-12-15',
      sections: [{ id: 'about', title: 'About', blocks: [{ kind: 'paragraph', text: 'Text.' }] }],
    });
    expect(legalDocumentProblems(complete, noEmail)).toEqual([]);
  });

  it('reports invalid dates, anchors, repeated and empty sections', () => {
    const problems = legalDocumentProblems(
      doc({
        preparedOn: '12/12/2026',
        effectiveDate: 'soon',
        sections: [
          { id: 'About Us', title: 'About', blocks: [{ kind: 'paragraph', text: 'x' }] },
          { id: 'faq', title: 'One', blocks: [{ kind: 'paragraph', text: 'x' }] },
          { id: 'faq', title: 'Two', blocks: [] },
        ],
      }),
      noEmail,
    );
    expect(problems).toEqual([
      'preparedOn must be YYYY-MM-DD.',
      'effectiveDate must be YYYY-MM-DD.',
      'Section id "About Us" is not a valid anchor.',
      'Section id "faq" is repeated.',
      'Section "faq" is empty.',
    ]);
  });

  it('formats dates the same in every time zone', () => {
    expect(formatLegalDate('2026-12-12')).toBe('12 December 2026');
    expect(formatLegalDate('2027-01-01')).toBe('1 January 2027');
  });
});
