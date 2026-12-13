import { ArrowRight, Radio } from 'lucide-react';
import type { CSSProperties, ReactNode } from 'react';
import { registerPathFor } from '@/app/navigation';
import { Tagline } from '@/components/brand/Tagline';
import { Countdown } from '@/components/event/Countdown';
import { LogoTile } from '@/components/event/SocietyLogo';
import { ButtonLink } from '@/components/ui/Button';
import { Container } from '@/components/ui/Container';
import {
  CATEGORY_LABELS,
  countCompetitionsByCategory,
  getEventStats,
  getOrganizers,
  organizerCredit,
  getVisibleCompetitions,
} from '@/domain/content';
import { getEventTiming } from '@/domain/eventDate';
import { COMPETITION_CATEGORIES, type EventContent } from '@/domain/types';
import { HeroPoster } from './HeroPoster';

const delay = (ms: number): CSSProperties => ({ animationDelay: `${ms}ms` });

function joinList(items: string[]): string {
  if (items.length < 2) return items.join('');
  return `${items.slice(0, -1).join(', ')} and ${items[items.length - 1]}`;
}

/**
 * Home hero: an event-poster composition on brand ink. The event name, date
 * status, venue and calls to action are real text; the supplied banner sits
 * intact inside the poster artwork on the right.
 */
export function Hero({ content, now }: { content: EventContent; now?: Date }) {
  const { event } = content;
  const organizers = getOrganizers(content);
  const timing = getEventTiming(event.date, now);
  const stats = getEventStats(content);
  const counts = countCompetitionsByCategory(getVisibleCompetitions(content));
  const categories = COMPETITION_CATEGORIES.filter((category) => counts[category] > 0).map(
    (category) => CATEGORY_LABELS[category].toLowerCase(),
  );

  return (
    <section aria-labelledby="hero-heading" className="relative isolate overflow-hidden on-ink">
      <Container className="grid gap-10 pt-10 pb-12 sm:pt-14 sm:pb-16 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)] lg:gap-14 lg:pt-12 lg:pb-16 xl:gap-20">
        <div>
          <p className="flex animate-rise flex-wrap items-center gap-x-2.5 gap-y-2 text-[0.9375rem] font-medium text-ink-secondary">
            {organizers.length > 0 && (
              <span className="flex gap-1.5">
                {organizers.map(
                  (organizer) =>
                    organizer.logo && (
                      <LogoTile key={organizer.id} logo={organizer.logo} alt="" size="sm" />
                    ),
                )}
              </span>
            )}
            <span>
              {organizers.length > 0
                ? `${organizerCredit(content)} ${organizers.length > 1 ? 'present' : 'presents'} the `
                : 'The '}
              {event.editionLabel.toLowerCase()}
            </span>
          </p>
          <h1
            id="hero-heading"
            style={delay(60)}
            className="mt-4 animate-rise text-[clamp(3.25rem,1.4rem+7.4vw,6.75rem)] leading-[0.9] font-extrabold tracking-[-0.045em]"
          >
            <span className="block">{event.name}</span>
            <span className="block tabular">{event.edition}</span>
          </h1>
          <p
            style={delay(120)}
            className="mt-5 animate-rise text-[clamp(1.75rem,1.2rem+1.9vw,2.625rem)] leading-tight font-semibold tracking-[-0.02em]"
          >
            <Tagline slogan={event.slogan} />
          </p>
          <p
            style={delay(180)}
            className="mt-6 max-w-[34rem] animate-rise text-lg leading-relaxed text-ink-secondary sm:text-[1.1875rem]"
          >
            One day, {stats.competitionCount} competitions in {joinList(categories)},{' '}
            {stats.freeSessionCount} free sessions and a {content.djNight.name} to close it.
          </p>

          {timing.state === 'upcoming' && (
            <div className="mt-8">
              {timing.precision === 'day' ? (
                <>
                  <p className="mb-3 text-sm font-semibold text-ink-secondary">
                    Countdown to event day
                  </p>
                  <Countdown
                    target={timing.startsAt}
                    label={`event day, ${timing.label}`}
                    doneLabel="It's event day"
                  />
                </>
              ) : (
                <Countdown target={timing.startsAt} label={`${event.name} ${event.edition}`} />
              )}
            </div>
          )}
          {timing.state === 'live' && (
            <p className="mt-8 inline-flex items-center gap-2 font-display text-lg font-semibold text-accent-mark">
              <Radio aria-hidden className="size-5" />
              Happening now
            </p>
          )}
          {timing.state === 'event_day' && (
            <p className="mt-8 inline-flex items-center gap-2 font-display text-lg font-semibold text-accent-mark">
              <Radio aria-hidden className="size-5" />
              It&apos;s event day
            </p>
          )}
          {timing.state === 'ended' && (
            <p className="mt-8 font-display text-lg font-semibold text-ink-secondary">
              {event.name} {event.edition} has ended. Thank you for joining us.
            </p>
          )}

          {/* Actions and facts are shown immediately; only headline copy animates. */}
          <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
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

          <dl className="mt-10 grid gap-x-6 gap-y-4 border-t border-border pt-5 sm:grid-cols-[auto_auto] sm:justify-start">
            <HeroFact label="When">{timing.label}</HeroFact>
            <HeroFact label="Where">
              {event.venue.name}, {event.venue.city}
            </HeroFact>
          </dl>
        </div>

        <HeroPoster counts={counts} />
      </Container>
    </section>
  );
}

function HeroFact({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="sm:border-r sm:border-border sm:pr-6 sm:last:border-r-0">
      <dt className="text-[0.8125rem] text-ink-muted">{label}</dt>
      <dd className="mt-1 text-[0.9375rem] font-semibold">{children}</dd>
    </div>
  );
}
