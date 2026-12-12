import { describe, expect, it } from 'vitest';
import { legalDocumentProblems, listPendingItems, type LegalDocument } from '@/domain/legal';
import { resolveContentTokens } from '@/domain/content';
import { eventContent } from './eventContent';
import {
  CONFIRMED_POLICY_DECISIONS,
  LEGAL_DOCUMENTS,
  LEGAL_OPEN_ITEMS,
  PRIVACY_CONTACT_EMAIL,
  PRIVACY_POLICY,
  REFUND_POLICY_TEXT,
  TERMS_AND_CONDITIONS,
} from './legalContent';

/** All text of a document, flattened for topic checks. */
function fullText(document: LegalDocument): string {
  return document.sections
    .flatMap((section) => [
      section.title,
      ...section.blocks.flatMap((block) =>
        block.kind === 'list'
          ? block.items.map((item) =>
              typeof item === 'string' ? item : `${item.term ?? ''} ${item.text}`,
            )
          : [block.text],
      ),
    ])
    .join('\n');
}

describe('legal content', () => {
  it.each(LEGAL_DOCUMENTS.map((document) => [document.title, document] as const))(
    '%s has no structural problems',
    (_title, document) => {
      expect(legalDocumentProblems(document)).toEqual([]);
    },
  );

  it('is confirmed by the organizers but not presented as formally approved', () => {
    for (const document of LEGAL_DOCUMENTS) {
      expect(document.status).toBe('confirmed');
      expect(document.effectiveDate).toBeNull();
      expect(fullText(document)).not.toMatch(/approved by (the )?(university|legal)/i);
    }
    expect(Object.keys(CONFIRMED_POLICY_DECISIONS)).toHaveLength(16);
  });

  it('ties every open point to a documented item, and uses every item', () => {
    const used = new Set(
      LEGAL_DOCUMENTS.flatMap((document) => listPendingItems(document).map((entry) => entry.item)),
    );
    expect([...used].sort()).toEqual(Object.keys(LEGAL_OPEN_ITEMS).sort());
  });

  it('marks which sections describe the preview and which describe production', () => {
    for (const document of LEGAL_DOCUMENTS) {
      expect(document.sections.map((section) => section.scope)).toContain('preview');
    }
    expect(PRIVACY_POLICY.sections.map((section) => section.scope)).toContain('live');
  });

  it('covers the confirmed privacy decisions and Google OAuth verification topics', () => {
    const text = fullText(PRIVACY_POLICY);
    for (const topic of [
      /BULCATHON 2026 Organizing Committee/, // D01
      /full name, email address and WhatsApp or phone number/i,
      /enrollment number/i,
      /CNIC number/i,
      /sender’s name, the transaction ID and a screenshot of the payment\. The amount due is calculated by the website/i, // D10
      /do not ask for your bank account number/i,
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
      /Only authorized administrators can see CNIC numbers, payment screenshots/, // D04
      /never receive CNIC numbers, phone numbers, email addresses or payment information/, // D05
      /separate private folders/, // D07
      /by hand; the website does not send automated messages/, // D08
      /within 30 days after the event, by \{\{retention\.deleteBy\}\}/, // D03
      /legal recordkeeping or to resolve an open payment dispute/,
      /it is not automatic/,
      /verify your identity before/, // D06
      /announce this in advance, together with how to opt out/, // D16
    ]) {
      expect(text).toMatch(topic);
    }
  });

  it('resolves the deletion date to 30 days after the event', () => {
    expect(resolveContentTokens('{{retention.deleteBy}}', eventContent)).toBe('15 January 2027');
  });

  it('describes the preview accurately: nothing stored, synthetic CNICs, no services', () => {
    const preview = PRIVACY_POLICY.sections.find((section) => section.id === 'preview');
    const text = preview ? fullText({ ...PRIVACY_POLICY, sections: [preview] }) : '';
    expect(text).toMatch(/Nothing you type .+ is sent to a server or saved/);
    expect(text).toMatch(/begin with 00000/);
    expect(text).toMatch(/does not set cookies/);
  });

  it('covers the confirmed registration terms', () => {
    const text = fullText(TERMS_AND_CONDITIONS);
    for (const topic of [
      /general rules\]\(\/rules\)/,
      /Pending verification/,
      /transaction ID can be used for only one registration/i,
      /Uploading a screenshot does not confirm your registration/, // D12
      /Pakistan Standard Time/, // D13
      /100%/, // D14
      /non-transferable/, // D15
      /Misconduct, cheating or harassment may result in disqualification/,
      /You keep ownership of your projects/, // D16
      /Registrations cancelled by participants are non-refundable/, // D11
    ]) {
      expect(text).toMatch(topic);
    }
    expect(eventContent.payment.refundPolicy).toBe(REFUND_POLICY_TEXT);
  });

  it('uses only the confirmed contact email and invents no timings or placeholder copy', () => {
    for (const document of LEGAL_DOCUMENTS) {
      const text = fullText(document);
      for (const [email] of text.matchAll(/[\w.+-]+@[\w-]+\.[\w.]+/g)) {
        expect(email).toBe(PRIVACY_CONTACT_EMAIL);
      }
      expect(text).not.toMatch(/\+?92[\d\s-]{6,}/);
      expect(text).not.toMatch(/\b\d{1,2}(:\d{2})?\s?(am|pm)\b/i);
      for (const [period] of text.matchAll(/\b\d+\s+(days|weeks|months|years)\b/gi)) {
        expect(period).toBe('30 days');
      }
      expect(text).not.toMatch(/\bTBA\b|lorem ipsum|social ticket/i);
      for (const [, href] of text.matchAll(/\]\(([^)]+)\)/g)) {
        expect(href).toMatch(/^(\/[a-z-]*|https:\/\/[\w.-]+\/[\w./-]*|mailto:[\w.+-]+@[\w.-]+)$/);
      }
    }
  });
});
