import { ArrowRight, CalendarClock, MapPin, Radio } from 'lucide-react';
import { registerPathFor } from '@/app/navigation';
import { Countdown } from '@/components/event/Countdown';
import { ButtonLink } from '@/components/ui/Button';
import { Container } from '@/components/ui/Container';
import { getOrganizer } from '@/domain/content';
import { getEventTiming } from '@/domain/eventDate';
import type { EventContent } from '@/domain/types';

/**
 * Home hero. The supplied banner is shown as contained artwork; the event
 * name, date, venue and calls to action are real text outside the image.
 */
export function Hero({ content, now }: { content: EventContent; now?: Date }) {
  const { event } = content;
  const organizer = getOrganizer(content);
  const timing = getEventTiming(event.date, now);

  return (
    <section aria-labelledby="hero-heading" className="relative overflow-hidden">
      <div aria-hidden className="absolute inset-0 bg-circuit" />
      <div
        aria-hidden
        className="absolute top-[-20%] left-[-10%] size-[36rem] animate-drift rounded-full bg-blue/20 blur-3xl"
      />
      <div
        aria-hidden
        className="absolute right-[-15%] bottom-[-30%] size-[32rem] animate-drift rounded-full bg-magenta/15 blur-3xl [animation-delay:-8s]"
      />
      <Container className="relative flex flex-col items-center pt-8 pb-16 text-center sm:pt-12 sm:pb-20">
        <picture className="block w-full max-w-4xl">
          <source
            type="image/webp"
            srcSet="/assets/brand/bulcathon-banner-960.webp 960w, /assets/brand/bulcathon-banner-1600.webp 1600w"
            sizes="(min-width: 1024px) 56rem, 100vw"
          />
          <img
            src="/assets/brand/bulcathon-banner.jpg"
            alt=""
            width={1600}
            height={900}
            fetchPriority="high"
            className="h-auto w-full rounded-[var(--radius-card)] border border-line/60 shadow-[var(--shadow-glow-violet)]"
          />
        </picture>

        {organizer && (
          <p className="mt-10 font-display text-xs font-semibold tracking-[0.3em] text-cyan uppercase sm:text-sm">
            {organizer.shortName} presents
          </p>
        )}
        <h1 id="hero-heading" className="mt-3 text-4xl font-bold sm:text-6xl lg:text-7xl">
          {event.name} <span className="text-gradient">{event.edition}</span>
        </h1>
        <p className="mt-4 font-display text-sm font-semibold tracking-[0.35em] text-fg-muted sm:text-base">
          {event.slogan}
        </p>

        <ul className="mt-7 flex flex-wrap items-center justify-center gap-3 text-sm sm:text-base">
          <li className="inline-flex items-center gap-2 rounded-full border border-line-strong bg-surface/60 px-4 py-2 text-fg backdrop-blur">
            <CalendarClock aria-hidden className="size-4 text-cyan" />
            {timing.label}
          </li>
          <li className="inline-flex items-center gap-2 rounded-full border border-line-strong bg-surface/60 px-4 py-2 text-fg backdrop-blur">
            <MapPin aria-hidden className="size-4 text-cyan" />
            {event.venue.name}, {event.venue.city}
          </li>
        </ul>

        {timing.state === 'upcoming' && (
          <div className="mt-8">
            <Countdown target={timing.startsAt} label={`${event.name} ${event.edition}`} />
          </div>
        )}
        {timing.state === 'live' && (
          <p className="mt-8 inline-flex items-center gap-2 font-display text-lg font-semibold text-cyan">
            <Radio aria-hidden className="size-5" />
            Happening now
          </p>
        )}
        {timing.state === 'ended' && (
          <p className="mt-8 font-display text-lg font-semibold text-fg-muted">
            {event.name} {event.edition} has ended. Thank you for joining us.
          </p>
        )}

        <div className="mt-9 flex w-full flex-col gap-3 sm:w-auto sm:flex-row">
          <ButtonLink to={registerPathFor()} size="lg">
            Register Now
          </ButtonLink>
          <ButtonLink
            to="/competitions"
            variant="secondary"
            size="lg"
            trailingIcon={<ArrowRight aria-hidden className="size-5" />}
          >
            Explore Competitions
          </ButtonLink>
        </div>
      </Container>
    </section>
  );
}
