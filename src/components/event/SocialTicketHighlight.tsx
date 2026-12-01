import { ArrowRight, PartyPopper, Ticket } from 'lucide-react';
import { ButtonLink } from '@/components/ui/Button';
import { Container } from '@/components/ui/Container';
import { formatPKR } from '@/domain/money';
import type { EventContent } from '@/domain/types';

export const SOCIAL_REGISTER_PATH = '/register?mode=social';

/** Social ticket rules and prices, derived from configuration. */
export function SocialTicketHighlight({ content }: { content: EventContent }) {
  const { socialTicket } = content;
  const rules = [
    {
      title: 'Students from other universities',
      body: 'A social ticket is included with every paid competition registration.',
    },
    {
      title: 'BULC students',
      body: `Add a social ticket for ${formatPKR(socialTicket.bulcAddOn)} with an individual competition entry. MUN delegates already have it included.`,
    },
    {
      title: 'Social only',
      body: `Not competing? Get a standalone ticket for ${formatPKR(socialTicket.standalone.bulc)} (BULC) or ${formatPKR(socialTicket.standalone.outsider)} (other universities).`,
    },
  ];

  return (
    <section aria-labelledby="social-heading" className="py-20">
      <Container>
        <div className="relative overflow-hidden rounded-[calc(var(--radius-card)+0.5rem)] border border-violet/40 bg-linear-to-br from-canvas-alt via-surface to-canvas p-6 sm:p-10 lg:p-12">
          <div aria-hidden className="absolute inset-0 bg-circuit opacity-60" />
          <div
            aria-hidden
            className="absolute -right-24 -bottom-24 size-80 rounded-full bg-magenta/20 blur-3xl"
          />
          <div className="relative grid gap-10 lg:grid-cols-[1fr_1.2fr] lg:items-center">
            <div>
              <p className="flex items-center gap-2 font-display text-xs font-semibold tracking-[0.25em] text-magenta uppercase">
                <PartyPopper aria-hidden className="size-4" />
                After the competitions
              </p>
              <h2 id="social-heading" className="mt-3 text-3xl font-bold text-fg sm:text-4xl">
                The BULCATHON Social
              </h2>
              <p className="mt-4 text-fg-muted">
                {socialTicket.inclusions
                  ? socialTicket.inclusions.join(' · ')
                  : `${socialTicket.description} Programme details will be announced.`}
              </p>
              <ButtonLink
                to={SOCIAL_REGISTER_PATH}
                className="mt-8"
                leadingIcon={<Ticket aria-hidden className="size-5" />}
                trailingIcon={<ArrowRight aria-hidden className="size-4" />}
              >
                Get a social ticket
              </ButtonLink>
            </div>
            <ul className="grid gap-4">
              {rules.map((rule) => (
                <li
                  key={rule.title}
                  className="rounded-xl border border-line bg-surface/70 p-5 backdrop-blur"
                >
                  <p className="font-semibold text-fg">{rule.title}</p>
                  <p className="mt-1 text-sm text-fg-muted">{rule.body}</p>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </Container>
    </section>
  );
}
