import { HeartHandshake } from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { Card } from '@/components/ui/Card';
import type { CommunityProgram, Society } from '@/domain/types';

/**
 * Informational community programme block. Never offers public registration.
 * Callers render it only for confirmed, visible programmes.
 */
export function CommunityProgramCard({
  program,
  society,
  headingLevel: Heading = 'h3',
}: {
  program: CommunityProgram;
  society?: Society;
  headingLevel?: 'h2' | 'h3';
}) {
  return (
    <Card className="overflow-hidden p-6 sm:p-8">
      <div
        aria-hidden
        className="absolute -top-20 -right-20 size-64 rounded-full bg-magenta/10 blur-3xl"
      />
      <div className="relative flex flex-col gap-6 md:flex-row md:items-start">
        <span className="inline-flex size-14 shrink-0 items-center justify-center rounded-2xl border border-magenta/40 bg-magenta/10 text-magenta">
          <HeartHandshake aria-hidden className="size-7" />
        </span>
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <Badge tone="magenta">Community engagement</Badge>
            <Badge>Informational only</Badge>
          </div>
          <Heading className="mt-3 text-2xl font-bold text-fg">{program.title}</Heading>
          {society && <p className="mt-1 text-sm text-fg-subtle">By {society.name}</p>}
          <p className="mt-3 text-fg-muted">{program.summary}</p>
          <ul className="mt-4 flex flex-wrap gap-2">
            {program.activities.map((activity) => (
              <li
                key={activity}
                className="rounded-full border border-line-strong px-3 py-1 text-sm text-fg-muted"
              >
                {activity}
              </li>
            ))}
          </ul>
        </div>
      </div>
    </Card>
  );
}
