import type { Competition, SocialTicketPricing } from '@/domain/types';
import { describeFees } from '@/domain/feeDisplay';
import { cn } from '@/lib/cn';

/** BULC / other-university fee pair with social-ticket notes and fee basis. */
export function FeeTable({
  competition,
  socialTicket,
  compact = false,
}: {
  competition: Competition;
  socialTicket: SocialTicketPricing;
  compact?: boolean;
}) {
  const { basis, lines } = describeFees(competition, socialTicket);
  return (
    <div>
      <dl className="grid grid-cols-2 gap-px overflow-hidden rounded-xl border border-line bg-line">
        {lines.map((line) => (
          <div key={line.affiliation} className="flex flex-col bg-surface-2/90 p-3">
            <dt className="text-xs text-fg-subtle">{line.label}</dt>
            <dd
              className={cn(
                'font-display font-semibold text-fg',
                compact ? 'text-lg' : 'text-xl sm:text-2xl',
              )}
            >
              {line.amount}
            </dd>
            <dd
              className={cn(
                'mt-0.5 text-xs leading-snug',
                line.pendingPolicy ? 'text-warning' : 'text-fg-muted',
              )}
            >
              {line.socialNote}
            </dd>
          </div>
        ))}
      </dl>
      <p className="mt-2 text-xs text-fg-subtle">Fee basis: {basis}</p>
    </div>
  );
}
