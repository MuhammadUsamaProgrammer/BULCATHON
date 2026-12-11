import { ArrowRight, PartyPopper, Ticket } from 'lucide-react';
import { ButtonLink } from '@/components/ui/Button';
import { Container } from '@/components/ui/Container';
import { formatPKR } from '@/domain/money';
import type { EventContent } from '@/domain/types';

export const SOCIAL_REGISTER_PATH = '/register?mode=social';

/** DJ Night ticket rules and prices, derived from configuration. Redesigned in U2. */
export function SocialTicketHighlight({ content }: { content: EventContent }) {
  const { djNight } = content;
  const rules = [
    {
      title: 'Outsiders',
      body: 'The DJ Night ticket is included with every paid registration.',
    },
    {
      title: 'MUN delegates',
      body: 'Included in the delegate fee.',
    },
    {
      title: 'BULC students in other competitions',
      body: `${formatPKR(djNight.bulcAddOn)} DJ Night ticket.`,
    },
    {
      title: 'DJ Night ticket only (no competition)',
      body: `${formatPKR(djNight.standalone.bulc)} for BULC students, ${formatPKR(djNight.standalone.outsider)} for outsiders.`,
    },
  ];

  return (
    <section aria-labelledby="social-heading" className="py-20">
      <Container>
        <div className="relative overflow-hidden rounded-[calc(var(--radius-card)+0.5rem)] border border-border bg-surface p-6 sm:p-10 lg:p-12">
          <div className="relative grid gap-10 lg:grid-cols-[1fr_1.2fr] lg:items-center">
            <div>
              <p className="flex items-center gap-2 font-display text-xs font-semibold tracking-[0.25em] text-magenta uppercase">
                <PartyPopper aria-hidden className="size-4" />
                After the competitions
              </p>
              <h2 id="social-heading" className="mt-3 text-3xl font-bold text-fg sm:text-4xl">
                {djNight.name}
              </h2>
              <p className="mt-4 text-fg-muted">{djNight.description}</p>
              <ButtonLink
                to={SOCIAL_REGISTER_PATH}
                className="mt-8"
                leadingIcon={<Ticket aria-hidden className="size-5" />}
                trailingIcon={<ArrowRight aria-hidden className="size-4" />}
              >
                Buy DJ Night Ticket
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
