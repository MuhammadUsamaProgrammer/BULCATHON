import { ArrowRight, Trophy, Users } from 'lucide-react';
import { Link } from 'react-router';
import { Badge } from '@/components/ui/Badge';
import { Card } from '@/components/ui/Card';
import { CATEGORY_LABELS } from '@/domain/content';
import { describePrizes } from '@/domain/feeDisplay';
import { formatPKR } from '@/domain/money';
import type { RegistrationStatus } from '@/domain/registrationStatus';
import type { Competition, Society, SocialTicketPricing } from '@/domain/types';
import type { CompetitionAvailability } from '@/services/contracts';
import { CATEGORY_TONES } from './categories';
import { FeeTable } from './FeeTable';
import { EVENT_ICONS } from './icons';
import { RegistrationStatusBadge } from './RegistrationStatusBadge';
import { SeatIndicator } from './SeatIndicator';
import { SocietyLogo } from './SocietyLogo';

export interface CompetitionCardProps {
  competition: Competition;
  society: Society | undefined;
  socialTicket: SocialTicketPricing;
  status: RegistrationStatus;
  availability?: CompetitionAvailability;
  headingLevel?: 'h2' | 'h3';
}

export function CompetitionCard({
  competition,
  society,
  socialTicket,
  status,
  availability,
  headingLevel: Heading = 'h3',
}: CompetitionCardProps) {
  const Icon = EVENT_ICONS[competition.icon];
  const prizes = describePrizes(competition);
  const winner = prizes.lines[0];

  return (
    <Card interactive className="group flex h-full flex-col p-5 sm:p-6">
      <div className="flex items-start justify-between gap-3">
        <span className="inline-flex size-12 items-center justify-center rounded-xl border border-line-strong bg-surface-3 text-cyan transition-colors group-hover:border-cyan/50">
          <Icon aria-hidden className="size-6" />
        </span>
        <div className="flex flex-wrap justify-end gap-1.5">
          <RegistrationStatusBadge status={status} />
          <Badge tone={CATEGORY_TONES[competition.category]}>
            {CATEGORY_LABELS[competition.category]}
          </Badge>
        </div>
      </div>

      <Heading className="mt-5 text-xl font-semibold text-fg">{competition.name}</Heading>
      {society && (
        <p className="mt-2 flex items-center gap-2 text-sm text-fg-muted">
          <SocietyLogo society={society} size="xs" />
          <span>
            {competition.societyCredit === 'powered' ? 'Powered by ' : ''}
            {society.shortName}
          </span>
        </p>
      )}
      <p className="mt-3 line-clamp-3 text-sm text-fg-muted">{competition.summary}</p>

      <dl className="mt-5 grid grid-cols-2 gap-3 text-sm">
        <div>
          <dt className="flex items-center gap-1.5 text-xs text-fg-subtle">
            <Users aria-hidden className="size-3.5" />
            Entry
          </dt>
          <dd className="mt-0.5 font-medium text-fg">{competition.entry.label}</dd>
        </div>
        {winner && (
          <div>
            <dt className="flex items-center gap-1.5 text-xs text-fg-subtle">
              <Trophy aria-hidden className="size-3.5" />
              {winner.label}
            </dt>
            <dd className="mt-0.5 font-medium text-fg">
              {competition.prizes.winner.amount !== null &&
                formatPKR(competition.prizes.winner.amount)}
              {prizes.packageTitle && <span className="block text-xs text-cyan">+ package</span>}
              {prizes.awardNote && (
                <span className="block text-xs text-fg-subtle">
                  per {competition.prizes.awardedPer}
                </span>
              )}
            </dd>
          </div>
        )}
      </dl>

      <div className="mt-5">
        <FeeTable competition={competition} socialTicket={socialTicket} compact />
      </div>

      {availability && availability.cap !== null && (
        <SeatIndicator availability={availability} className="mt-5" />
      )}

      <div className="mt-auto pt-6">
        <Link
          to={`/competitions/${competition.slug}`}
          aria-label={`View details for ${competition.name}`}
          className="inline-flex min-h-11 items-center gap-2 font-semibold text-cyan after:absolute after:inset-0 after:rounded-[var(--radius-card)] after:content-[''] hover:text-white"
        >
          View details
          <ArrowRight
            aria-hidden
            className="size-4 transition-transform group-hover:translate-x-0.5 motion-reduce:transition-none"
          />
        </Link>
      </div>
    </Card>
  );
}
