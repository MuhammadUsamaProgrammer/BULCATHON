import { ArrowRight, AtSign, Mail, MessageCircle } from 'lucide-react';
import type { ReactNode } from 'react';
import { Link } from 'react-router';
import { SocietyLogo } from '@/components/event/SocietyLogo';
import { SocialLinks } from '@/components/event/SocietyCard';
import { PageHeader } from '@/components/layout/PageHeader';
import { PageMeta } from '@/components/layout/PageMeta';
import { Accordion } from '@/components/ui/Accordion';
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
    <div className="flex items-start gap-4 rounded-[var(--radius-card)] border border-border bg-surface p-5">
      <span className="inline-flex size-11 shrink-0 items-center justify-center rounded-[var(--radius-control)] bg-surface-muted text-ink">
        {icon}
      </span>
      <div className="min-w-0">
        <h3 className="font-semibold text-ink">{title}</h3>
        <div className="mt-1 text-sm break-words text-ink-secondary">{children}</div>
      </div>
    </div>
  );
}

const comingSoon = <span className="text-ink-muted">Coming soon</span>;

/**
 * Official FAQs and contact. Contact details and society links appear only
 * once the organizers supply verified values; nothing is guessed.
 */
export function FAQContactPage() {
  const { content } = useEventContent();
  const { email, whatsapp, instagram } = content.event.contact;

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
      <Container className="space-y-20 py-12 sm:py-16">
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
                        className="inline-flex min-h-11 items-center gap-2 font-semibold text-link hover:text-ink"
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
            description={
              email
                ? 'For general event inquiries, email the organizers. Other contact details will be published here once confirmed.'
                : 'Official contact details will be published here once confirmed by the organizers.'
            }
          />
          <div className="mt-8 grid gap-4 md:grid-cols-3">
            <ContactCard icon={<Mail aria-hidden className="size-5" />} title="Event email">
              {email ? (
                <a href={`mailto:${email}`} className="font-semibold text-link hover:text-ink">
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
                  className="font-semibold text-link hover:text-ink"
                >
                  Follow BULCATHON<span className="sr-only"> (opens in a new tab)</span>
                </a>
              ) : (
                comingSoon
              )}
            </ContactCard>
          </div>

          <div className="mt-12">
            <h3 className="text-xl font-bold text-ink">Society social links</h3>
            <ul className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {content.societies.map((society) => (
                <li
                  key={society.id}
                  className="flex items-center gap-4 rounded-[var(--radius-card)] border border-border bg-surface p-4"
                >
                  <SocietyLogo society={society} size="md" />
                  <div className="min-w-0">
                    <p className="font-semibold text-ink">{society.name}</p>
                    <SocialLinks society={society} />
                  </div>
                </li>
              ))}
            </ul>
            <Link
              to="/organizers"
              className="mt-4 inline-flex min-h-11 items-center gap-2 font-semibold text-link hover:text-ink"
            >
              Meet the organizers
              <ArrowRight aria-hidden className="size-4" />
            </Link>
          </div>
        </section>
      </Container>
    </>
  );
}
