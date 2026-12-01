import { PageHeader } from '@/components/layout/PageHeader';
import { PageMeta } from '@/components/layout/PageMeta';
import { Container } from '@/components/ui/Container';
import { resolveContentTokens } from '@/domain/content';
import { useEventContent } from '@/hooks/useEventContent';

export function FAQContactPage() {
  const { content } = useEventContent();

  return (
    <>
      <PageMeta
        title="FAQ & Contact"
        description="Answers to common questions about BULCATHON 2026."
      />
      <PageHeader eyebrow="Help" title="FAQ & Contact" />
      <Container className="space-y-12 py-12">
        <section aria-labelledby="faq-heading">
          <h2 id="faq-heading" className="text-2xl font-bold">
            Frequently asked questions
          </h2>
          <dl className="mt-6 space-y-6">
            {content.faqs.map((faq) => (
              <div key={faq.id}>
                <dt className="font-semibold text-fg">{faq.question}</dt>
                {faq.answer.map((paragraph) => (
                  <dd key={paragraph} className="mt-2 text-fg-muted">
                    {resolveContentTokens(paragraph, content)}
                  </dd>
                ))}
              </div>
            ))}
          </dl>
        </section>
        <section id="contact" aria-labelledby="contact-heading">
          <h2 id="contact-heading" className="text-2xl font-bold">
            Contact
          </h2>
          <p className="mt-4 text-fg-muted">
            Event email, WhatsApp and Instagram details are coming soon.
          </p>
        </section>
      </Container>
    </>
  );
}
