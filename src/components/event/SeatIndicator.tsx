import { Armchair } from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import type { CompetitionAvailability } from '@/services/contracts';
import { cn } from '@/lib/cn';

/** Remaining-seat meter for capped competitions. Demo counts are labelled. */
export function SeatIndicator({
  availability,
  className,
}: {
  availability: CompetitionAvailability;
  className?: string;
}) {
  const { cap, remaining, isDemoData, unit } = availability;
  if (cap === null || remaining === null) return null;

  const noun = unit === 'teams' ? 'team places' : 'seats';
  const filledPercent = Math.min(100, Math.round(((cap - remaining) / cap) * 100));
  const soldOut = remaining === 0;

  return (
    <div className={cn('space-y-2', className)}>
      <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
        <span className="inline-flex items-center gap-1.5 font-medium text-fg">
          <Armchair aria-hidden className="size-4 text-cyan" />
          {soldOut ? `All ${cap} ${noun} taken` : `${remaining} of ${cap} ${noun} left`}
        </span>
        {isDemoData && <Badge tone="violet">Demo count</Badge>}
      </div>
      <div aria-hidden className="h-1.5 overflow-hidden rounded-full bg-surface-3">
        <div
          className={cn('h-full rounded-full', soldOut ? 'bg-danger' : 'bg-brand')}
          style={{ width: `${filledPercent}%` }}
        />
      </div>
    </div>
  );
}
