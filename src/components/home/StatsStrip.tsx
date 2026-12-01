import { Building2, Globe2, Trophy, Zap } from 'lucide-react';
import { Container } from '@/components/ui/Container';
import { getEventStats } from '@/domain/content';
import { formatPKR } from '@/domain/money';
import type { EventContent } from '@/domain/types';

/** Headline numbers, derived from configuration rather than typed in. */
export function StatsStrip({ content }: { content: EventContent }) {
  const stats = getEventStats(content);
  const items = [
    { icon: Zap, value: String(stats.competitionCount), label: 'Competitions' },
    { icon: Trophy, value: formatPKR(stats.prizePool), label: 'Prize pool' },
    { icon: Building2, value: String(stats.societyCount), label: 'Societies' },
    { icon: Globe2, value: 'Open', label: 'to all universities' },
  ];

  return (
    <section aria-label="Event highlights" className="border-y border-line/60 bg-surface/40">
      <Container>
        <dl className="grid grid-cols-2 gap-y-2 py-6 lg:grid-cols-4 lg:divide-x lg:divide-line/60">
          {items.map(({ icon: Icon, value, label }) => (
            <div key={label} className="flex flex-col-reverse items-center gap-1 p-4 text-center">
              <dt className="text-sm text-fg-muted">{label}</dt>
              <dd className="flex items-center gap-2 font-display text-2xl font-bold whitespace-nowrap text-fg sm:text-4xl">
                <Icon aria-hidden className="size-5 text-cyan sm:size-6" />
                {value}
              </dd>
            </div>
          ))}
        </dl>
      </Container>
    </section>
  );
}
