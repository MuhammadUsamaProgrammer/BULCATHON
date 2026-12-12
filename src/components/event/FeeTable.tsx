import type { Competition, DjNightContent } from '@/domain/types';
import { describeFees } from '@/domain/feeDisplay';
import { cn } from '@/lib/cn';

/** BULC / other-university fee pair with social-ticket notes and fee basis. */
export function FeeTable({
  competition,
  djNight,
  compact = false,
}: {
  competition: Competition;
  djNight: DjNightContent;
  compact?: boolean;
}) {
  const { basis, lines } = describeFees(competition, djNight);
  return (
    <div>
      <dl className="grid grid-cols-2 overflow-hidden rounded-[var(--radius-control)] bg-surface-muted">
        {lines.map((line) => (
          <div
            key={line.affiliation}
            className="flex flex-col p-3 not-first:border-l not-first:border-border"
          >
            <dt className="text-xs font-medium text-ink-muted">{line.label}</dt>
            <dd
              className={cn(
                'font-display font-bold tracking-[-0.02em] text-ink tabular',
                compact ? 'text-xl' : 'text-2xl sm:text-[1.75rem]',
              )}
            >
              {line.amount}
            </dd>
            <dd
              className={cn(
                'mt-0.5 text-xs leading-snug',
                line.pendingPolicy ? 'font-medium text-warning' : 'text-ink-secondary',
              )}
            >
              {line.socialNote}
            </dd>
          </div>
        ))}
      </dl>
      <p className="mt-2 text-xs text-ink-muted">
        Fee basis: {basis}
        {competition.entry.kind === 'team' &&
          '. The team leader’s university sets the fee for the whole team; it is not multiplied by the number of members.'}
      </p>
    </div>
  );
}
