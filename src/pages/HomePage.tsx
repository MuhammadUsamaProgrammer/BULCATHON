import { ArrowRight, CalendarClock, MapPin } from 'lucide-react';
import { registerPathFor } from '@/app/navigation';
import { PageMeta } from '@/components/layout/PageMeta';
import { ButtonLink } from '@/components/ui/Button';
import { Container } from '@/components/ui/Container';
import { getEventStats } from '@/domain/content';
import { getEventTiming } from '@/domain/eventDate';
import { formatPKR } from '@/domain/money';
import { useEventContent } from '@/hooks/useEventContent';

export function HomePage() {
  const { content } = useEventContent();
  const { event } = content;
  const stats = getEventStats(content);
  const timing = getEventTiming(event.date);

  const statItems = [
    { value: String(stats.competitionCount), label: 'Competitions' },
    { value: formatPKR(stats.prizePool), label: 'Prize Pool' },
    { value: String(stats.societyCount), label: 'Societies' },
    { value: 'Open', label: 'to all universities' },
  ];

  return (
    <>
      <PageMeta />
      <section className="relative overflow-hidden">
        <div aria-hidden className="absolute inset-0 bg-circuit" />
        <div
          aria-hidden
          className="absolute top-[-20%] left-[-10%] size-[36rem] animate-drift rounded-full bg-blue/20 blur-3xl"
        />
        <div
          aria-hidden
          className="absolute right-[-15%] bottom-[-30%] size-[32rem] animate-drift rounded-full bg-magenta/15 blur-3xl [animation-delay:-8s]"
        />
        <Container className="relative flex flex-col items-center py-12 text-center sm:py-16">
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
          <h1 className="mt-10 text-4xl font-bold sm:text-6xl">
            {event.name} <span className="text-gradient">{event.edition}</span>
          </h1>
          <p className="mt-3 font-display text-sm font-semibold tracking-[0.35em] text-fg-muted sm:text-base">
            {event.slogan}
          </p>
          <ul className="mt-6 flex flex-col items-center gap-2 text-fg-muted sm:flex-row sm:gap-6">
            <li className="flex items-center gap-2">
              <CalendarClock aria-hidden className="size-4 text-cyan" />
              {timing.label}
            </li>
            <li className="flex items-center gap-2">
              <MapPin aria-hidden className="size-4 text-cyan" />
              {event.venue.name}, {event.venue.city}
            </li>
          </ul>
          <div className="mt-8 flex w-full flex-col gap-3 sm:w-auto sm:flex-row">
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

      <section aria-label="Event highlights" className="border-y border-line/60 bg-surface/40">
        <Container>
          <dl className="grid grid-cols-2 divide-line/60 py-8 lg:grid-cols-4 lg:divide-x">
            {statItems.map((item) => (
              <div
                key={item.label}
                className="flex flex-col-reverse items-center gap-1 p-4 text-center"
              >
                <dt className="text-sm text-fg-muted">{item.label}</dt>
                <dd className="font-display text-3xl font-bold text-fg sm:text-4xl">
                  {item.value}
                </dd>
              </div>
            ))}
          </dl>
        </Container>
      </section>
    </>
  );
}
