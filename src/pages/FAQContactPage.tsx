import { ArrowRight, AtSign, Mail, MessageCircle } from 'lucide-react';
import type { ReactNode } from 'react';
import { Link } from 'react-router';
import { PageHeader } from '@/components/layout/PageHeader';
import { PageMeta } from '@/components/layout/PageMeta';
import { Accordion } from '@/components/ui/Accordion';
import { Card } from '@/components/ui/Card';
import { Container } from '@/components/ui/Container';
import { SectionHeading } from '@/components/ui/SectionHeading';
import { resolveContentTokens } from '@/domain/content';
import { useEventContent } from '@/hooks/useEventContent';

function ContactCard({
  icon,
  title,
  children,
}: {
  icon: ReactNode;
  title: string;
  children: ReactNode;
}) {
  return (
    <Card className="flex items-start gap-4 p-5">
      <span className="inline-flex size-11 shrink-0 items-center justify-center rounded-xl border border-line-strong bg-surface-3 text-cyan">
        {icon}
      </span>
      <div className="min-w-0">
        <h3 className="font-semibold text-fg">{title}</h3>
        <div className="mt-1 text-sm break-words text-fg-muted">{children}</div>
      </div>
    </Card>
  );
}

const comingSoon = <span className="text-fg-subtle">Coming soon</span>;

export function FAQContactPage() {
  const { content } = useEventContent();
  const { email, whatsapp, instagram } = content.event.contact;
  const societiesWithLinks = content.societies.filter((society) => society.links.length > 0);

  return (
    <>
      <PageMeta
        title="FAQ & Contact"
        description="Answers to common questions about BULCATHON 2026 and how to reach the organizers."
      />
      <PageHeader
        eyebrow="Help"
        title="FAQ & Contact"
        description="Answers to common questions about taking part in BULCATHON 2026."
      />
      <Container className="space-y-20 py-12">
        <section aria-labelledby="faq-heading">
          <SectionHeading id="faq-heading" title="Frequently asked questions" />
          <div className="mt-8 max-w-4xl">
            <Accordion
              items={content.faqs.map((faq) => ({
                id: faq.id,
                title: faq.question,
                content: (
                  <div className="space-y-3">
                    {faq.answer.map((paragraph) => (
                      <p key={paragraph}>{resolveContentTokens(paragraph, content)}</p>
                    ))}
                    {faq.link && (
                      <Link
                        to={faq.link.to}
                        className="inline-flex min-h-11 items-center gap-2 font-semibold text-cyan hover:text-white"
                      >
                        {faq.link.label}
                        <ArrowRight aria-hidden className="size-4" />
                      </Link>
                    )}
                  </div>
                ),
              }))}
            />
          </div>
        </section>

        <section id="contact" aria-labelledby="contact-heading">
          <SectionHeading
            id="contact-heading"
            title="Contact"
            description="Official contact details will be published here once confirmed by the organizers."
          />
          <div className="mt-8 grid gap-4 md:grid-cols-3">
            <ContactCard icon={<Mail aria-hidden className="size-5" />} title="Event email">
              {email ? (
                <a href={`mailto:${email}`} className="text-cyan hover:text-white">
                  {email}
                </a>
              ) : (
                comingSoon
              )}
            </ContactCard>
            <ContactCard icon={<MessageCircle aria-hidden className="size-5" />} title="WhatsApp">
              {whatsapp ?? comingSoon}
            </ContactCard>
            <ContactCard icon={<AtSign aria-hidden className="size-5" />} title="Instagram">
              {instagram ? (
                <a
                  href={instagram.url}
                  target="_blank"
                  rel="noreferrer noopener"
                  className="text-cyan hover:text-white"
                >
                  Follow BULCATHON<span className="sr-only"> (opens in a new tab)</span>
                </a>
              ) : (
                comingSoon
              )}
            </ContactCard>
          </div>

          <div className="mt-10">
            <h3 className="text-lg font-semibold text-fg">Society social links</h3>
            {societiesWithLinks.length > 0 ? (
              <ul className="mt-3 space-y-2">
                {societiesWithLinks.map((society) => (
                  <li key={society.id} className="text-fg-muted">
                    {society.name}:{' '}
                    {society.links.map((link) => (
                      <a
                        key={link.url}
                        href={link.url}
                        target="_blank"
                        rel="noreferrer noopener"
                        className="mr-3 text-cyan hover:text-white"
                      >
                        {link.platform}
                      </a>
                    ))}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-3 text-fg-muted">
                Society Instagram links will be added once the societies share them. Meanwhile,{' '}
                <Link
                  to="/societies"
                  className="text-cyan underline underline-offset-4 hover:text-white"
                >
                  meet the societies
                </Link>
                .
              </p>
            )}
          </div>
        </section>
      </Container>
    </>
  );
}
