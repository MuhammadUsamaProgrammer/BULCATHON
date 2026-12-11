import { ArrowRight, Check, Lock, Music2, Sparkles, Trophy, Users } from 'lucide-react';
import type { ReactNode } from 'react';
import { registerPathFor } from '@/app/navigation';
import { ButtonLink } from '@/components/ui/Button';
import { CATEGORY_LABELS, FEE_BASIS_LABELS, getCompetitionPrizePool } from '@/domain/content';
import { formatPKR } from '@/domain/money';
import type { RegistrationStatus } from '@/domain/registrationStatus';
import type { Competition, Society } from '@/domain/types';
import { cn } from '@/lib/cn';
import { CompetitionArt } from './art/CompetitionArt';
import { CATEGORY_ART } from './art/palette';
import { SocietyLogo } from './SocietyLogo';

function Fact({ icon, label, children }: { icon: ReactNode; label: string; children: ReactNode }) {
  return (
    <div className="min-w-0">
      <dt className="flex items-center gap-1.5 text-[0.8125rem] text-ink-muted">
        {icon}
        {label}
      </dt>
      <dd className="mt-1 text-[0.9375rem] font-semibold text-ink">{children}</dd>
    </div>
  );
}

/**
 * Larger editorial card for a headline competition (Launchpad Live, MUN).
 * Everything shown is derived from canonical content: entry, both fee tiers
 * with their basis, the cash prize pool and split, the competition's featured
 * points, and either the winning-team opportunity (with its conditions) or the
 * award titles and DJ Night inclusion. No seat counts (F06).
 */
export function FeaturedCompetitionCard({
  competition,
  society,
  status,
  headingLevel: Heading = 'h3',
}: {
  competition: Competition;
  society: Society | undefined;
  status: RegistrationStatus;
  headingLevel?: 'h2' | 'h3';
}) {
  const palette = CATEGORY_ART[competition.category];
  const { fee, prizes, featured } = competition;
  const opportunity = prizes.opportunityPackage;
  const djIncludedForAll = fee.bulc.social === 'included' && fee.outsider.social === 'included';
  const headingId = `featured-${competition.slug}`;

  return (
    <article
      aria-labelledby={headingId}
      className="group relative flex h-full flex-col overflow-hidden rounded-[var(--radius-feature)] border border-border bg-surface"
    >
      <div className={cn('relative h-40 overflow-hidden sm:h-48', palette.surface)}>
        <CompetitionArt
          competitionId={competition.id}
          category={competition.category}
          className="transition-transform duration-500 ease-out group-hover:-translate-x-2 motion-reduce:transition-none"
        />
        <div className="absolute top-4 left-5 flex flex-wrap items-center gap-2 sm:left-6">
          <span className={cn('text-sm font-semibold', palette.onSurface)}>
            {CATEGORY_LABELS[competition.category]} division
          </span>
        </div>
        <span className="absolute bottom-4 left-5 inline-flex items-center gap-1.5 rounded-full bg-brand-ink px-3 py-1 text-[0.8125rem] font-semibold text-white sm:left-6">
          <Sparkles aria-hidden className="size-3.5 text-brand-cyan" />
          Featured
        </span>
      </div>

      <div className="flex flex-1 flex-col p-6 sm:p-8">
        {featured && (
          <p className="font-display text-lg font-semibold tracking-[-0.01em] text-ink-secondary">
            {featured.headline}
          </p>
        )}
        <Heading
          id={headingId}
          className="mt-2 text-[1.875rem] leading-[1.05] font-extrabold tracking-[-0.035em] text-ink sm:text-[2.25rem]"
        >
          {competition.name}
        </Heading>
        {society && (
          <p className="mt-4 flex items-center gap-3 text-sm text-ink-secondary">
            <SocietyLogo society={society} size="md" />
            <span>
              {competition.societyCredit === 'powered' ? 'Powered by' : 'Organized by'}{' '}
              <span className="font-semibold text-ink">{society.name}</span>
            </span>
          </p>
        )}

        <dl className="mt-6 grid grid-cols-1 gap-x-6 gap-y-4 border-y border-border py-5 min-[420px]:grid-cols-3">
          <Fact icon={<Users aria-hidden className="size-3.5" />} label="Entry">
            {competition.entry.label}
          </Fact>
          <Fact
            icon={
              <span aria-hidden className="font-semibold">
                Rs
              </span>
            }
            label="Fee"
          >
            <span className="tabular">
              {formatPKR(fee.bulc.amount)} BULC
              <span className="block">{formatPKR(fee.outsider.amount)} outsiders</span>
            </span>
            <span className="block text-xs font-normal text-ink-muted">
              {FEE_BASIS_LABELS[fee.basis]}
            </span>
          </Fact>
          <Fact icon={<Trophy aria-hidden className="size-3.5" />} label="Prize pool">
            <span className="tabular">{formatPKR(getCompetitionPrizePool(competition))}</span>
            {/* Without an opportunity block, the split is listed under Awards. */}
            {opportunity && (
              <span className="block text-xs font-normal text-ink-muted tabular">
                {prizes.winner.label} {formatPKR(prizes.winner.amount ?? 0)} ·{' '}
                {prizes.runnerUp.label} {formatPKR(prizes.runnerUp.amount ?? 0)}
              </span>
            )}
          </Fact>
        </dl>

        {featured && (
          <ul className="mt-6 space-y-3">
            {featured.points.map((point) => (
              <li
                key={point}
                className="flex gap-3 text-[0.9375rem] leading-relaxed text-ink-secondary"
              >
                <Check aria-hidden className="mt-1 size-4 shrink-0 text-success" />
                {point}
              </li>
            ))}
          </ul>
        )}

        {opportunity && (
          <section
            aria-labelledby={`${headingId}-opportunity`}
            className="mt-6 rounded-[var(--radius-card)] bg-surface-muted p-5"
          >
            <h4
              id={`${headingId}-opportunity`}
              className="font-display text-lg font-bold tracking-[-0.01em] text-ink"
            >
              {opportunity.title}
            </h4>
            <ul className="mt-3 space-y-2.5">
              {opportunity.items.map((item) => (
                <li key={item} className="flex gap-3 text-[0.9375rem] leading-relaxed text-ink">
                  <span aria-hidden className="mt-2.5 h-0.5 w-3 shrink-0 bg-ink" />
                  {item}
                </li>
              ))}
            </ul>
            {opportunity.context && (
              <p className="mt-3 text-sm text-ink-secondary">{opportunity.context}</p>
            )}
            <p className="mt-3 text-sm text-ink-muted">{opportunity.disclaimer}</p>
          </section>
        )}

        {!opportunity && (
          <section
            aria-labelledby={`${headingId}-awards`}
            className="mt-6 rounded-[var(--radius-card)] bg-surface-muted p-5"
          >
            <h4
              id={`${headingId}-awards`}
              className="font-display text-lg font-bold tracking-[-0.01em] text-ink"
            >
              Awards
            </h4>
            <ul className="mt-3 grid gap-x-6 gap-y-3 sm:grid-cols-2">
              {[prizes.winner, prizes.runnerUp, ...prizes.additional].map((award) => (
                <li key={award.label} className="flex gap-3 text-[0.9375rem] text-ink">
                  <Trophy aria-hidden className="mt-0.5 size-4 shrink-0 text-ink-secondary" />
                  <span>
                    <span className="font-semibold">{award.label}</span>
                    <span className="block text-ink-secondary tabular">
                      {award.amount !== null ? formatPKR(award.amount) : award.note}
                    </span>
                  </span>
                </li>
              ))}
              {djIncludedForAll && (
                <li className="flex gap-3 text-[0.9375rem] text-ink">
                  <Music2 aria-hidden className="mt-0.5 size-4 shrink-0 text-ink-secondary" />
                  <span>
                    <span className="font-semibold">DJ Night included</span>
                    <span className="block text-ink-secondary">For every delegate, both tiers</span>
                  </span>
                </li>
              )}
            </ul>
          </section>
        )}

        <div className="mt-auto flex flex-col gap-3 pt-7 sm:flex-row sm:flex-wrap">
          {status.open ? (
            <ButtonLink
              to={registerPathFor(competition.slug)}
              aria-label={`Register for ${competition.name}`}
              trailingIcon={<ArrowRight aria-hidden className="size-4" />}
            >
              Register
            </ButtonLink>
          ) : (
            <p className="inline-flex min-h-12 items-center gap-2 text-sm font-semibold text-ink-secondary">
              <Lock aria-hidden className="size-4" />
              {status.message}
            </p>
          )}
          <ButtonLink
            to={`/competitions/${competition.slug}`}
            variant="secondary"
            aria-label={`Full details and rules for ${competition.name}`}
          >
            Details and rules
          </ButtonLink>
        </div>
      </div>
    </article>
  );
}
