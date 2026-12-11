import { describe, expect, it } from 'vitest';
import { legalDocumentProblems, listPendingDecisions, type LegalDocument } from '@/domain/legal';
import { eventContent } from './eventContent';
import {
  LEGAL_DECISIONS,
  LEGAL_DOCUMENTS,
  PRIVACY_POLICY,
  TERMS_AND_CONDITIONS,
} from './legalContent';

const contactEmail = eventContent.event.contact.email;

/** All text of a document, flattened for topic checks. */
function fullText(document: LegalDocument): string {
  return document.sections
    .flatMap((section) => [
      section.title,
      ...section.blocks.flatMap((block) => {
        switch (block.kind) {
          case 'list':
            return block.items.map((item) =>
              typeof item === 'string' ? item : `${item.term ?? ''} ${item.text}`,
            );
          case 'contact':
            return [block.pendingText];
          default:
            return [block.text];
        }
      }),
    ])
    .join('\n');
}

describe('legal content', () => {
  it.each(LEGAL_DOCUMENTS.map((document) => [document.title, document] as const))(
    '%s has no structural problems',
    (_title, document) => {
      expect(legalDocumentProblems(document, { contactEmail })).toEqual([]);
    },
  );

  it('stays a draft while organizer decisions are open', () => {
    for (const document of LEGAL_DOCUMENTS) {
      expect(document.status).toBe('draft');
      expect(document.effectiveDate).toBeNull();
      expect(listPendingDecisions(document, { contactEmail }).length).toBeGreaterThan(0);
    }
  });

  it('ties every open point to a documented decision, and uses every decision', () => {
    const used = new Set(
      LEGAL_DOCUMENTS.flatMap((document) =>
        listPendingDecisions(document, { contactEmail: null }).map((item) => item.decision),
      ),
    );
    expect([...used].sort()).toEqual(Object.keys(LEGAL_DECISIONS).sort());
  });

  it('marks which sections describe the preview and which describe production', () => {
    for (const document of LEGAL_DOCUMENTS) {
      const scopes = document.sections.map((section) => section.scope);
      expect(scopes).toContain('now');
      expect(scopes).toContain('planned');
    }
  });

  it('covers the privacy topics Google OAuth verification and the organizers asked for', () => {
    const text = fullText(PRIVACY_POLICY);
    for (const topic of [
      /full name, email address and WhatsApp or phone number/i,
      /enrollment number/i,
      /CNIC number/i,
      /account holder’s name, the bank or wallet/i,
      /screenshot of your payment/i,
      /Firebase Authentication/,
      /Cloud Firestore/,
      /Google Drive API/,
      /Vercel/,
      /`drive\.file` scope/,
      /accessed, used, stored and shared/i,
      /Google API Services User Data Policy\]\(https:\/\/developers\.google\.com\/terms\/api-services-user-data-policy\)/,
      /Limited Use requirements/,
      /never sign in with Google/,
      /never included in the website’s code/,
      /correct or delete/i,
      /contact email for privacy/i,
    ]) {
      expect(text).toMatch(topic);
    }
  });

  it('describes the preview accurately: nothing stored, synthetic CNICs, no services', () => {
    const preview = PRIVACY_POLICY.sections.find((section) => section.id === 'preview');
    const text = preview ? fullText({ ...PRIVACY_POLICY, sections: [preview] }) : '';
    expect(text).toMatch(/Nothing you type .+ is sent to a server or saved/);
    expect(text).toMatch(/begin with 00000/);
    expect(text).toMatch(/Firebase and Google Drive are not connected/);
    expect(text).toMatch(/does not set cookies/);
  });

  it('covers the registration terms and leaves refunds to the organizers', () => {
    const text = fullText(TERMS_AND_CONDITIONS);
    for (const topic of [
      /Registration/,
      /Your responsibilities/,
      /general rules\]\(\/rules\)/,
      /Pending verification/,
      /one discount code per registration/i,
      /DJ Night ticket/,
      /Abusive language, harassment and cheating/,
      /Confirmed/,
      /\{\{payment\.refundPolicy\}\}/,
    ]) {
      expect(text).toMatch(topic);
    }
    expect(eventContent.payment.refundPolicy).toBeNull();
  });

  it('invents no contact details, timings or placeholder copy', () => {
    for (const document of LEGAL_DOCUMENTS) {
      const text = fullText(document);
      expect(text).not.toMatch(/@(?!example\.com)[\w-]+\.\w+/);
      expect(text).not.toMatch(/\+?92[\d\s-]{6,}/);
      expect(text).not.toMatch(/\b\d{1,2}(:\d{2})?\s?(am|pm)\b/i);
      expect(text).not.toMatch(/\b\d+\s+(days|weeks|months|years)\b/i);
      expect(text).not.toMatch(/\bTBA\b|lorem ipsum|social ticket/i);
      for (const [, href] of text.matchAll(/\]\(([^)]+)\)/g)) {
        expect(href).toMatch(/^(\/[a-z-]*|https:\/\/[\w.-]+\/[\w./-]*)$/);
      }
    }
  });
});
