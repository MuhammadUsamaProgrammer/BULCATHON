import { ArrowRight, Trophy, Users } from 'lucide-react';
import { Link } from 'react-router';
import { Card } from '@/components/ui/Card';
import { CATEGORY_LABELS } from '@/domain/content';
import { describePrizes } from '@/domain/feeDisplay';
import { formatPKR } from '@/domain/money';
import type { RegistrationStatus } from '@/domain/registrationStatus';
import type { Competition, Society, SocialTicketPricing } from '@/domain/types';
import type { CompetitionAvailability } from '@/services/contracts';
import { cn } from '@/lib/cn';
import { CompetitionArt } from './art/CompetitionArt';
import { CATEGORY_ART } from './art/palette';
import { FeeTable } from './FeeTable';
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
  const prizes = describePrizes(competition);
  const winner = prizes.lines[0];
  const palette = CATEGORY_ART[competition.category];

  return (
    <Card interactive className="group flex h-full flex-col overflow-hidden">
      <div className={cn('relative h-32 overflow-hidden sm:h-36', palette.surface)}>
        <CompetitionArt
          competitionId={competition.id}
          category={competition.category}
          className="transition-transform duration-300 ease-out group-hover:-translate-x-1.5 motion-reduce:transition-none"
        />
        <span
          className={cn(
            'absolute top-3.5 left-4 text-[0.8125rem] font-semibold',
            palette.onSurface,
          )}
        >
          {CATEGORY_LABELS[competition.category]}
        </span>
        <div className="absolute right-3 bottom-3">
          <RegistrationStatusBadge status={status} />
        </div>
      </div>

      <div className="flex flex-1 flex-col p-5 sm:p-6">
        <Heading className="text-[1.3125rem] leading-snug font-bold tracking-[-0.015em] text-ink">
          {competition.name}
        </Heading>
        {society && (
          <p className="mt-2 flex items-center gap-2 text-sm text-ink-secondary">
            <SocietyLogo society={society} size="xs" />
            <span>
              {competition.societyCredit === 'powered' ? 'Powered by ' : ''}
              {society.shortName}
            </span>
          </p>
        )}
        <p className="mt-3 line-clamp-3 text-[0.9375rem] leading-relaxed text-ink-secondary">
          {competition.summary}
        </p>

        <dl className="mt-5 grid grid-cols-2 gap-4 border-t border-border pt-4 text-sm">
          <div>
            <dt className="flex items-center gap-1.5 text-[0.8125rem] text-ink-muted">
              <Users aria-hidden className="size-3.5" />
              Entry
            </dt>
            <dd className="mt-1 font-semibold text-ink">{competition.entry.label}</dd>
          </div>
          {winner && (
            <div>
              <dt className="flex items-center gap-1.5 text-[0.8125rem] text-ink-muted">
                <Trophy aria-hidden className="size-3.5" />
                {winner.label}
              </dt>
              <dd className="mt-1 font-semibold text-ink tabular">
                {competition.prizes.winner.amount !== null &&
                  formatPKR(competition.prizes.winner.amount)}
                {prizes.packageTitle && (
                  <span className="block text-xs font-medium text-link">+ opportunity package</span>
                )}
                {prizes.awardNote && (
                  <span className="block text-xs font-normal text-ink-muted">
                    per {competition.prizes.awardedPer}
                  </span>
                )}
              </dd>
            </div>
          )}
        </dl>

        <div className="mt-4">
          <FeeTable competition={competition} socialTicket={socialTicket} compact />
        </div>

        {availability && availability.cap !== null && (
          <SeatIndicator availability={availability} className="mt-5" />
        )}

        <div className="mt-auto pt-5">
          <Link
            to={`/competitions/${competition.slug}`}
            aria-label={`View details for ${competition.name}`}
            className="inline-flex min-h-11 items-center gap-2 font-semibold text-link after:absolute after:inset-0 after:rounded-[var(--radius-card)] after:content-[''] hover:text-ink"
          >
            View details
            <ArrowRight
              aria-hidden
              className="size-4 transition-transform group-hover:translate-x-0.5 motion-reduce:transition-none"
            />
          </Link>
        </div>
      </div>
    </Card>
  );
}
