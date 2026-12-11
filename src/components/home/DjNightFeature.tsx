import { ArrowRight, Ticket } from 'lucide-react';
import { DJ_NIGHT_PATH, DJ_TICKET_PATH } from '@/app/navigation';
import { Equalizer } from '@/components/dj/StageArt';
import { ButtonLink } from '@/components/ui/Button';
import { Container } from '@/components/ui/Container';
import { getDjTicketRules } from '@/domain/djNight';
import { formatPKR } from '@/domain/money';
import type { EventContent } from '@/domain/types';

/**
 * Stage-inspired backdrop: flat, low-opacity light beams from a rig, ring
 * linework like a speaker cone and an equalizer band. Original artwork; no
 * performer imagery, no glow or gradients.
 */
function StageArt() {
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 -z-10 overflow-hidden">
      <svg
        focusable="false"
        viewBox="0 0 1200 640"
        preserveAspectRatio="xMidYMin slice"
        className="absolute inset-0 size-full"
      >
        {/* Lighting rig */}
        <rect x="0" y="0" width="1200" height="10" fill="#ffffff" fillOpacity="0.08" />
        {/* Beams */}
        <polygon points="250,10 290,10 520,640 40,640" fill="#ffffff" fillOpacity="0.035" />
        <polygon points="600,10 640,10 980,640 470,640" fill="#00d8ed" fillOpacity="0.05" />
        <polygon
          points="930,10 970,10 1200,560 1200,640 800,640"
          fill="#9b7cf0"
          fillOpacity="0.07"
        />
        <polygon points="80,10 110,10 0,300 0,180" fill="#f414bd" fillOpacity="0.06" />
        {/* Fixtures */}
        <g fill="#ffffff" fillOpacity="0.55">
          <rect x="252" y="8" width="36" height="12" rx="3" />
          <rect x="602" y="8" width="36" height="12" rx="3" />
          <rect x="932" y="8" width="36" height="12" rx="3" />
          <rect x="78" y="8" width="34" height="12" rx="3" />
        </g>
        {/* Speaker-cone rings, low behind the equalizer */}
        <g fill="none" stroke="#ffffff" strokeOpacity="0.08" strokeWidth="1.5">
          <circle cx="1080" cy="600" r="80" />
          <circle cx="1080" cy="600" r="150" />
          <circle cx="1080" cy="600" r="220" />
          <circle cx="1080" cy="600" r="290" />
        </g>
      </svg>

      <Equalizer className="absolute inset-x-0 bottom-0 h-16 px-4 opacity-30 sm:h-24" />
    </div>
  );
}

function PriceRow({ label, note, price }: { label: string; note?: string; price: string }) {
  return (
    <li className="flex items-baseline justify-between gap-4 py-3.5">
      <span className="min-w-0">
        <span className="block font-semibold text-ink">{label}</span>
        {note && <span className="mt-0.5 block text-sm text-ink-secondary">{note}</span>}
      </span>
      <span className="shrink-0 font-display text-xl font-bold tracking-[-0.02em] text-ink tabular">
        {price}
      </span>
    </li>
  );
}

/** Who already has a DJ Night ticket and what a ticket costs otherwise. */
export function DjNightTickets({ content }: { content: EventContent }) {
  const { djNight } = content;
  const { included, options } = getDjTicketRules(content);

  return (
    <div className="relative rounded-[var(--radius-feature)] bg-surface p-6 ring-1 ring-white/10 sm:p-8">
      <h3 className="flex items-center gap-2 text-lg font-bold text-white">
        <Ticket aria-hidden className="size-5 text-brand-cyan" />
        {djNight.name} tickets
      </h3>

      <p className="mt-5 text-sm font-semibold text-brand-cyan">Already included</p>
      <ul className="mt-1 divide-y divide-border">
        {included.map((rule) => (
          <PriceRow key={rule.id} label={rule.label} note={rule.note} price="Included" />
        ))}
      </ul>

      {/* Ticket-stub perforation */}
      <div aria-hidden className="relative -mx-6 my-5 sm:-mx-8">
        <span className="absolute top-1/2 -left-3 size-6 -translate-y-1/2 rounded-full bg-brand-ink" />
        <span className="absolute top-1/2 -right-3 size-6 -translate-y-1/2 rounded-full bg-brand-ink" />
        <div className="mx-6 border-t-2 border-dashed border-white/20 sm:mx-8" />
      </div>

      <p className="text-sm font-semibold text-brand-cyan">Buy a ticket</p>
      <ul className="mt-1 divide-y divide-border">
        {options.map((option) => (
          <PriceRow
            key={option.id}
            label={
              option.kind === 'standalone' ? `DJ Night only, ${option.audience}` : option.audience
            }
            note={option.note}
            price={formatPKR(option.amount)}
          />
        ))}
      </ul>
    </div>
  );
}

/**
 * Home DJ Night feature (F04): a full-width stage panel with the official
 * copy, who is already covered, and the paid ticket prices. Every price comes
 * from configuration. No DJ, time, room or setlist is stated.
 */
export function DjNightFeature({ content }: { content: EventContent }) {
  const { djNight } = content;

  return (
    <section
      aria-labelledby="dj-night-heading"
      className="relative isolate overflow-hidden on-ink py-20 sm:py-28 lg:py-32"
    >
      <StageArt />
      <Container className="relative grid gap-12 pb-16 sm:pb-20 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)] lg:items-center lg:gap-16">
        <div>
          <p className="text-[0.9375rem] font-semibold text-brand-cyan">After the last round</p>
          <h2
            id="dj-night-heading"
            className="mt-3 text-[clamp(4rem,2rem+9vw,9.5rem)] leading-[0.85] font-extrabold tracking-[-0.055em] text-white"
          >
            {djNight.name}
          </h2>
          <p className="mt-7 max-w-[36rem] text-lg leading-relaxed text-ink-secondary sm:text-[1.1875rem]">
            {djNight.description}
          </p>
          <p className="mt-4 max-w-[36rem] text-[0.9375rem] text-ink-secondary">
            <span className="font-semibold text-white">Who can attend: </span>
            {djNight.attendance}
          </p>
          <div className="mt-9 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
            <ButtonLink
              to={DJ_TICKET_PATH}
              size="lg"
              leadingIcon={<Ticket aria-hidden className="size-5" />}
            >
              Buy DJ Night Ticket
            </ButtonLink>
            <ButtonLink
              to={DJ_NIGHT_PATH}
              variant="secondary"
              size="lg"
              trailingIcon={<ArrowRight aria-hidden className="size-5" />}
            >
              Explore DJ Night
            </ButtonLink>
          </div>
        </div>

        <DjNightTickets content={content} />
      </Container>
    </section>
  );
}
