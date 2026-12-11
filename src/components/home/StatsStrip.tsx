import { Container } from '@/components/ui/Container';
import { getEventStats } from '@/domain/content';
import { formatPKR } from '@/domain/money';
import type { EventContent } from '@/domain/types';
import { cn } from '@/lib/cn';

/**
 * Headline numbers as an open editorial band, derived from configuration.
 * The prize pool is the focal figure; the others are supporting facts.
 */
export function StatsStrip({ content }: { content: EventContent }) {
  const stats = getEventStats(content);
  const rest = [
    { value: String(stats.competitionCount), label: 'Competitions' },
    { value: String(stats.divisionCount), label: 'Divisions' },
    { value: String(stats.societyCount), label: 'Societies' },
  ];

  return (
    <section aria-label="Event highlights" className="pt-14 sm:pt-16 lg:pt-28">
      <Container>
        <dl className="grid grid-cols-3 border-y border-border lg:grid-cols-[1.7fr_1fr_1fr_1fr]">
          <div className="col-span-3 flex flex-col-reverse border-b border-border py-7 lg:col-span-1 lg:border-r lg:border-b-0 lg:py-9 lg:pr-8">
            <dt className="mt-2 text-[0.9375rem] text-ink-secondary">
              prize pool — a winner and runner-up award in every competition
            </dt>
            <dd className="font-display text-[clamp(3.25rem,2rem+4.6vw,5.75rem)] leading-none font-extrabold tracking-[-0.045em] text-primary tabular">
              {formatPKR(stats.prizePool)}
            </dd>
          </div>
          {rest.map(({ value, label }, index) => (
            <div
              key={label}
              className={cn(
                'flex flex-col-reverse justify-end py-6 lg:py-9 lg:pl-8',
                index < 2 && 'border-r border-border pr-3 sm:pr-5',
                index > 0 && 'pl-3 sm:pl-5',
              )}
            >
              <dt className="mt-2 text-sm text-ink-secondary sm:text-[0.9375rem]">{label}</dt>
              <dd className="font-display text-[clamp(2.125rem,1.5rem+2.6vw,4rem)] leading-none font-extrabold tracking-[-0.04em] text-ink tabular">
                {value}
              </dd>
            </div>
          ))}
        </dl>
      </Container>
    </section>
  );
}
