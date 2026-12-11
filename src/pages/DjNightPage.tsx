import { ArrowDown, ArrowRight, CalendarDays, Check, MapPin, Ticket } from 'lucide-react';
import { DJ_TICKET_PATH, registerPathFor } from '@/app/navigation';
import { Equalizer, StageBackdrop } from '@/components/dj/StageArt';
import { PageMeta } from '@/components/layout/PageMeta';
import { Accordion } from '@/components/ui/Accordion';
import { ButtonLink } from '@/components/ui/Button';
import { buttonClasses } from '@/components/ui/buttonStyles';
import { Container } from '@/components/ui/Container';
import { resolveContentTokens } from '@/domain/content';
import { getDjTicketRules, type DjTicketOption } from '@/domain/djNight';
import { getEventTiming } from '@/domain/eventDate';
import { formatPKR } from '@/domain/money';
import type { EventContent } from '@/domain/types';
import { useEventContent } from '@/hooks/useEventContent';
import { cn } from '@/lib/cn';

/** Accent per ticket, from the banner's own cyan / magenta / violet. */
const TICKET_ACCENTS: Record<DjTicketOption['id'], { bar: string; text: string }> = {
  'dj-only-bulc': { bar: 'bg-brand-cyan', text: 'text-brand-cyan' },
  'dj-only-outsider': { bar: 'bg-brand-magenta', text: 'text-[#ff7ad9]' },
  'bulc-add-on': { bar: 'bg-brand-violet-light', text: 'text-brand-violet-light' },
};

/** Echoed display headline: a solid word over an offset outline copy. */
function EchoTitle({
  children,
  id,
  as: Tag = 'h1',
  className,
}: {
  children: string;
  id: string;
  as?: 'h1' | 'h2';
  className?: string;
}) {
  return (
    <Tag
      id={id}
      className={cn('relative font-extrabold tracking-[-0.055em] text-white', className)}
    >
      <span
        aria-hidden
        className="absolute top-[0.05em] left-[0.05em] w-full text-transparent select-none [-webkit-text-stroke:2px_var(--color-brand-magenta)]"
      >
        {children}
      </span>
      <span className="relative">{children}</span>
    </Tag>
  );
}

/** Decorative "admit one" ticket beside the hero headline. */
function HeroTicket({ content }: { content: EventContent }) {
  const { djNight, event } = content;
  const from = Math.min(djNight.standalone.bulc, djNight.standalone.outsider, djNight.bulcAddOn);
  return (
    <div aria-hidden className="relative hidden rotate-[-5deg] lg:block">
      <div className="relative w-[22rem] overflow-hidden rounded-[1.25rem] bg-white text-brand-ink shadow-[var(--shadow-overlay)]">
        <div className="flex h-2">
          <span className="flex-1 bg-brand-cyan" />
          <span className="flex-1 bg-brand-violet" />
          <span className="flex-1 bg-brand-magenta" />
        </div>
        <div className="p-7">
          <p className="text-xs font-bold tracking-[0.3em] text-brand-violet uppercase">
            Admit one
          </p>
          <p className="mt-3 font-display text-[3.25rem] leading-none font-extrabold tracking-[-0.05em]">
            {djNight.name}
          </p>
          <p className="mt-2 text-sm font-semibold text-[#484e60]">
            {event.name} {event.edition} · closing night
          </p>
        </div>
        <div className="relative">
          <span className="absolute top-1/2 -left-3 size-6 -translate-y-1/2 rounded-full bg-brand-ink" />
          <span className="absolute top-1/2 -right-3 size-6 -translate-y-1/2 rounded-full bg-brand-ink" />
          <div className="mx-6 border-t-2 border-dashed border-brand-ink/20" />
        </div>
        <div className="flex items-end justify-between p-7">
          <div>
            <p className="text-xs font-semibold text-[#5c6272]">Tickets from</p>
            <p className="font-display text-3xl font-extrabold tabular">{formatPKR(from)}</p>
          </div>
          <div className="flex h-12 items-end gap-[3px]">
            {[3, 1, 2, 1, 3, 2, 1, 1, 3, 1, 2, 3, 1, 2].map((w, i) => (
              <span key={i} className="h-full bg-brand-ink" style={{ width: `${w}px` }} />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

function TicketCard({ option }: { option: DjTicketOption }) {
  const accent = TICKET_ACCENTS[option.id];
  const standalone = option.kind === 'standalone';
  return (
    <article className="relative flex h-full flex-col overflow-hidden rounded-[1.25rem] bg-surface ring-1 ring-white/10">
      <span aria-hidden className={cn('h-1.5', accent.bar)} />
      <div className="p-6 sm:p-7">
        <p className={cn('text-sm font-semibold', accent.text)}>
          {standalone ? 'DJ Night only' : 'Add-on'}
        </p>
        <h3 className="mt-1 text-xl leading-snug font-bold text-white">{option.audience}</h3>
        <p className="mt-5 font-display text-[3.25rem] leading-none font-extrabold tracking-[-0.045em] text-white tabular">
          {formatPKR(option.amount)}
        </p>
        <p className="mt-2 text-[0.9375rem] text-ink-secondary">{option.note}</p>
      </div>
      <div aria-hidden className="relative">
        <span className="absolute top-1/2 -left-3 size-6 -translate-y-1/2 rounded-full bg-brand-ink" />
        <span className="absolute top-1/2 -right-3 size-6 -translate-y-1/2 rounded-full bg-brand-ink" />
        <div className="mx-6 border-t-2 border-dashed border-white/15" />
      </div>
      <div className="mt-auto p-6 sm:p-7">
        {standalone ? (
          <ButtonLink
            to={DJ_TICKET_PATH}
            fullWidth
            aria-label={`Buy DJ Night ticket, ${option.audience}, ${formatPKR(option.amount)}`}
            leadingIcon={<Ticket aria-hidden className="size-4" />}
          >
            Buy DJ Night Ticket
          </ButtonLink>
        ) : (
          <ButtonLink
            to={registerPathFor()}
            variant="secondary"
            fullWidth
            trailingIcon={<ArrowRight aria-hidden className="size-4" />}
          >
            Register for a competition
          </ButtonLink>
        )}
      </div>
    </article>
  );
}

/**
 * The canonical DJ Night page (F04, F10): the event's closing night as a
 * festival attraction. Official copy and prices only — no performers,
 * timings, rooms or setlists are stated.
 */
export function DjNightPage() {
  const { content } = useEventContent();
  const { djNight, event } = content;
  const { included, options } = getDjTicketRules(content);
  const timing = getEventTiming(event.date);
  const faq = (id: string) => content.faqs.find((item) => item.id === id);
  const includedFaq = faq('dj-night');
  const paymentFaq = faq('payment-verification');

  const faqItems = [
    {
      id: 'dj-attend',
      title: 'Who can attend the DJ Night?',
      content: <p>{djNight.attendance}</p>,
    },
    ...(includedFaq
      ? [
          {
            id: includedFaq.id,
            title: includedFaq.question,
            content: (
              <div className="space-y-3">
                {includedFaq.answer.map((paragraph) => (
                  <p key={paragraph}>{resolveContentTokens(paragraph, content)}</p>
                ))}
              </div>
            ),
          },
        ]
      : []),
    {
      id: 'dj-without-competition',
      title: 'Can I come only for the DJ Night?',
      content: (
        <p>
          Yes. A DJ Night ticket on its own costs {formatPKR(djNight.standalone.bulc)} for BULC
          students and {formatPKR(djNight.standalone.outsider)} for outsiders. No competition entry
          is needed.
        </p>
      ),
    },
    ...(paymentFaq
      ? [
          {
            id: paymentFaq.id,
            title: 'How is my ticket confirmed?',
            content: (
              <div className="space-y-3">
                {paymentFaq.answer.map((paragraph) => (
                  <p key={paragraph}>{resolveContentTokens(paragraph, content)}</p>
                ))}
              </div>
            ),
          },
        ]
      : []),
  ];

  const steps = [
    { title: 'Pick your ticket', text: 'DJ Night only, or add it to a competition registration.' },
    { title: 'Register and pay', text: 'Fill in your details and upload proof of payment.' },
    {
      title: 'Get confirmed',
      text: 'An organizer verifies your payment and confirms your ticket.',
    },
  ];

  return (
    <>
      <PageMeta title={djNight.name} description={djNight.description} />

      <div className="on-ink">
        {/* Hero */}
        <section aria-labelledby="dj-title" className="relative isolate overflow-hidden">
          <StageBackdrop />
          <Container className="grid min-h-[min(52rem,calc(100dvh-var(--header-height)))] items-center gap-12 pt-20 pb-32 sm:pt-28 sm:pb-40 lg:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]">
            <div>
              <p className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3.5 py-1.5 text-sm font-semibold text-white">
                <span aria-hidden className="size-2 rounded-full bg-brand-magenta" />
                {event.name} {event.edition} · closing night
              </p>
              <EchoTitle
                id="dj-title"
                className="mt-6 text-[clamp(4.5rem,2rem+11vw,11rem)] leading-[0.82]"
              >
                {djNight.name}
              </EchoTitle>
              <ul className="mt-8 flex flex-col gap-2 text-[0.9375rem] font-semibold text-white sm:flex-row sm:flex-wrap sm:gap-x-6">
                <li className="flex items-center gap-2">
                  <CalendarDays aria-hidden className="size-4 text-brand-cyan" />
                  {timing.label}
                </li>
                <li className="flex items-center gap-2">
                  <MapPin aria-hidden className="size-4 text-brand-cyan" />
                  {event.venue.name}
                </li>
              </ul>
              <p className="mt-6 max-w-[36rem] text-lg leading-relaxed text-ink-secondary sm:text-[1.1875rem]">
                {djNight.description}
              </p>
              <div className="mt-9 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
                <ButtonLink
                  to={DJ_TICKET_PATH}
                  size="lg"
                  leadingIcon={<Ticket aria-hidden className="size-5" />}
                >
                  Buy DJ Night Ticket
                </ButtonLink>
                <a href="#tickets" className={buttonClasses({ variant: 'secondary', size: 'lg' })}>
                  See ticket prices
                  <ArrowDown aria-hidden className="size-5" />
                </a>
              </div>
            </div>
            <div className="flex justify-center lg:justify-end">
              <HeroTicket content={content} />
            </div>
          </Container>
        </section>

        {/* Tickets */}
        <section
          id="tickets"
          aria-labelledby="tickets-heading"
          className="border-t border-border py-20 sm:py-24"
        >
          <Container>
            <div className="max-w-2xl">
              <p className="text-[0.9375rem] font-semibold text-brand-cyan">Tickets</p>
              <h2
                id="tickets-heading"
                className="mt-2 text-[2.25rem] leading-[1.05] font-extrabold tracking-[-0.035em] text-white sm:text-[3rem]"
              >
                Get your ticket
              </h2>
              <p className="mt-4 text-lg text-ink-secondary">
                Many guests already have one. Check below before you buy.
              </p>
            </div>

            <ul className="mt-10 grid gap-5 md:grid-cols-3">
              {options.map((option) => (
                <li key={option.id}>
                  <TicketCard option={option} />
                </li>
              ))}
            </ul>

            {included.length > 0 && (
              <section
                aria-labelledby="included-heading"
                className="mt-6 rounded-[1.25rem] border border-white/15 p-6 sm:p-7"
              >
                <h3 id="included-heading" className="text-lg font-bold text-white">
                  Already included, no extra ticket needed
                </h3>
                <ul className="mt-4 grid gap-4 sm:grid-cols-2">
                  {included.map((rule) => (
                    <li key={rule.id} className="flex gap-3">
                      <span className="mt-0.5 inline-flex size-7 shrink-0 items-center justify-center rounded-full bg-brand-cyan text-brand-ink">
                        <Check aria-hidden className="size-4" strokeWidth={3} />
                      </span>
                      <span>
                        <span className="block font-semibold text-white">{rule.label}</span>
                        <span className="block text-[0.9375rem] text-ink-secondary">
                          {rule.note}
                        </span>
                      </span>
                    </li>
                  ))}
                </ul>
              </section>
            )}
          </Container>
        </section>

        {/* How it works */}
        <section aria-labelledby="steps-heading" className="border-t border-border py-20 sm:py-24">
          <Container className="grid gap-10 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.6fr)] lg:gap-16">
            <div>
              <h2
                id="steps-heading"
                className="text-[2.25rem] leading-[1.05] font-extrabold tracking-[-0.035em] text-white sm:text-[3rem]"
              >
                Three steps to the dance floor
              </h2>
              <p className="mt-4 text-[1.0625rem] text-ink-secondary">{djNight.attendance}</p>
            </div>
            <ol className="grid gap-5 sm:grid-cols-3">
              {steps.map((step, index) => (
                <li key={step.title} className="border-t-2 border-brand-cyan/60 pt-5">
                  <span
                    aria-hidden
                    className="font-display text-[2.5rem] leading-none font-extrabold text-brand-cyan tabular"
                  >
                    {String(index + 1).padStart(2, '0')}
                  </span>
                  <h3 className="mt-3 text-lg font-bold text-white">{step.title}</h3>
                  <p className="mt-1.5 text-[0.9375rem] text-ink-secondary">{step.text}</p>
                </li>
              ))}
            </ol>
          </Container>
        </section>

        {/* FAQ */}
        <section aria-labelledby="dj-faq-heading" className="border-t border-border py-20 sm:py-24">
          <Container className="grid gap-10 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.6fr)] lg:gap-16">
            <h2
              id="dj-faq-heading"
              className="text-[2.25rem] leading-[1.05] font-extrabold tracking-[-0.035em] text-white sm:text-[3rem]"
            >
              Questions
            </h2>
            <Accordion items={faqItems} />
          </Container>
        </section>

        {/* Closing call to action, running straight into the footer */}
        <section
          aria-labelledby="dj-cta-heading"
          className="relative isolate overflow-hidden border-t border-border pt-20 pb-36 sm:pt-28 sm:pb-44"
        >
          <div aria-hidden className="pointer-events-none absolute inset-0 -z-10">
            <svg
              focusable="false"
              viewBox="0 0 1440 480"
              preserveAspectRatio="xMidYMid slice"
              className="absolute inset-0 size-full"
            >
              <g fill="none" stroke="#ffffff" strokeOpacity="0.06" strokeWidth="1.5">
                {[80, 150, 220, 290, 360].map((r) => (
                  <circle key={r} cx="1180" cy="240" r={r} />
                ))}
              </g>
            </svg>
            <Equalizer className="absolute inset-x-0 bottom-0 h-14 px-4 opacity-25 sm:h-20" />
          </div>
          <Container className="flex flex-col items-start gap-8 lg:flex-row lg:items-end lg:justify-between">
            <EchoTitle
              id="dj-cta-heading"
              as="h2"
              className="text-[clamp(2.75rem,1.6rem+5vw,5.5rem)] leading-[0.92]"
            >
              See you on the dance floor.
            </EchoTitle>
            <ButtonLink
              to={DJ_TICKET_PATH}
              size="lg"
              className="shrink-0"
              leadingIcon={<Ticket aria-hidden className="size-5" />}
            >
              Buy DJ Night Ticket
            </ButtonLink>
          </Container>
        </section>
      </div>
    </>
  );
}
