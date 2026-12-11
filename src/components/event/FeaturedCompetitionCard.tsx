import {
  ArrowRight,
  Award,
  GraduationCap,
  Lightbulb,
  Lock,
  type LucideIcon,
  Medal,
  Music2,
  Network,
  Sparkles,
  Trophy,
} from 'lucide-react';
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

/** Icons for benefit tiles, in content order. */
const HIGHLIGHT_ICONS: LucideIcon[] = [GraduationCap, Lightbulb, Network];

interface Tile {
  key: string;
  icon: LucideIcon;
  /** Large value (awards) or bold title (benefits). */
  value: string;
  label: string;
  large: boolean;
}

function KeyNumber({
  label,
  children,
  note,
}: {
  label: string;
  children: ReactNode;
  note?: string;
}) {
  return (
    <div className="min-w-0">
      <dt className="text-[0.8125rem] text-ink-muted">{label}</dt>
      <dd className="mt-1 font-display text-[1.375rem] leading-tight font-bold tracking-[-0.02em] text-ink tabular">
        {children}
      </dd>
      {note && <dd className="mt-0.5 text-xs text-ink-muted">{note}</dd>}
    </div>
  );
}

/**
 * Larger editorial card for a headline competition (Launchpad Live, MUN;
 * F07, F08). Built for scanning: the featured headline on the artwork, short
 * format tags, three key numbers, then benefit or award tiles. Everything is
 * derived from canonical content; no seat counts (F06).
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
  const tilesHeadingId = `${headingId}-tiles`;
  const TileHeading = Heading === 'h2' ? 'h3' : 'h4';

  const tiles: Tile[] = opportunity
    ? (featured?.highlights ?? []).map((item, index) => ({
        key: item.title,
        icon: HIGHLIGHT_ICONS[index % HIGHLIGHT_ICONS.length] ?? Sparkles,
        value: item.title,
        label: item.detail,
        large: false,
      }))
    : [
        ...[prizes.winner, prizes.runnerUp].map((award, index) => ({
          key: award.label,
          icon: index === 0 ? Trophy : Medal,
          value: formatPKR(award.amount ?? 0),
          label: award.label,
          large: true,
        })),
        ...prizes.additional.map((award) => ({
          key: award.label,
          icon: Award,
          value: award.amount !== null ? formatPKR(award.amount) : (award.note ?? ''),
          label: award.label,
          large: true,
        })),
        ...(djIncludedForAll
          ? [
              {
                key: 'dj',
                icon: Music2,
                value: 'Included',
                label: 'DJ Night ticket, both tiers',
                large: true,
              },
            ]
          : []),
      ];

  return (
    <article
      aria-labelledby={headingId}
      className="group @container relative flex h-full flex-col overflow-hidden rounded-[var(--radius-feature)] border border-border bg-surface"
    >
      {/* Narrow cards stack the headline under the artwork so they never collide; wider cards overlay it. */}
      <div className={cn('relative overflow-hidden @[30rem]:h-60', palette.surface)}>
        <div className="relative h-44 @[30rem]:absolute @[30rem]:inset-0 @[30rem]:h-auto">
          <CompetitionArt
            competitionId={competition.id}
            category={competition.category}
            className="transition-transform duration-500 ease-out group-hover:-translate-x-2 motion-reduce:transition-none"
          />
        </div>
        <div className="absolute inset-x-5 top-4 flex items-center gap-2 @[30rem]:inset-x-7 @[30rem]:top-5">
          <span className={cn('text-sm font-semibold', palette.onSurface)}>
            {CATEGORY_LABELS[competition.category]} division
          </span>
          <span className="inline-flex items-center gap-1 rounded-full bg-brand-ink px-2.5 py-0.5 text-xs font-semibold text-white">
            <Sparkles aria-hidden className="size-3 text-brand-cyan" />
            Featured
          </span>
        </div>
        {featured && (
          <p
            className={cn(
              'relative px-5 pt-1 pb-5 font-display text-[1.5rem] leading-[1.08] font-extrabold tracking-[-0.03em] @[30rem]:absolute @[30rem]:bottom-6 @[30rem]:left-7 @[30rem]:max-w-[15ch] @[30rem]:p-0 @[30rem]:text-[2rem] @[30rem]:leading-[1.05]',
              palette.onSurface,
            )}
          >
            {featured.headline}
          </p>
        )}
      </div>

      <div className="flex flex-1 flex-col p-6 sm:p-8">
        {society && (
          <p className="flex items-center gap-3 text-sm text-ink-secondary">
            <SocietyLogo society={society} size="lg" />
            <span>
              {competition.societyCredit === 'powered' ? 'Powered by' : 'Organized by'}{' '}
              <span className="font-semibold text-ink">{society.name}</span>
            </span>
          </p>
        )}
        <Heading
          id={headingId}
          className="mt-5 text-[1.75rem] leading-[1.08] font-extrabold tracking-[-0.035em] text-ink sm:text-[2.125rem]"
        >
          {competition.name}
        </Heading>

        {featured && featured.tags.length > 0 && (
          <ul aria-label="Format" className="mt-4 flex flex-wrap gap-2">
            {featured.tags.map((tag) => (
              <li
                key={tag}
                className="rounded-full border border-border bg-canvas px-3 py-1 text-[0.8125rem] font-medium text-ink-secondary"
              >
                {tag}
              </li>
            ))}
          </ul>
        )}

        <dl className="mt-6 grid grid-cols-2 gap-x-6 gap-y-5 border-y border-border py-5 sm:grid-cols-3">
          <div className="col-span-2 min-w-0 sm:col-span-1">
            <dt className="text-[0.8125rem] text-ink-muted">Prize pool</dt>
            <dd className="mt-1 font-display text-[2rem] leading-none font-extrabold tracking-[-0.035em] text-primary tabular">
              {formatPKR(getCompetitionPrizePool(competition))}
            </dd>
            {prizes.awardedPer !== 'participant' && (
              <dd className="mt-1 text-xs text-ink-muted">per {prizes.awardedPer}</dd>
            )}
          </div>
          <KeyNumber label="Fee" note={FEE_BASIS_LABELS[fee.basis]}>
            <span className="block">{formatPKR(fee.bulc.amount)} BULC</span>
            <span className="block text-base font-semibold text-ink-secondary">
              {formatPKR(fee.outsider.amount)} outsiders
            </span>
          </KeyNumber>
          <KeyNumber label="Entry">{competition.entry.label}</KeyNumber>
        </dl>

        {tiles.length > 0 && (
          <section aria-labelledby={tilesHeadingId} className="mt-6">
            <TileHeading id={tilesHeadingId} className="text-sm font-semibold text-ink-secondary">
              {opportunity ? opportunity.title : 'Awards'}
            </TileHeading>
            <ul className={cn('mt-3 grid gap-3', opportunity ? 'sm:grid-cols-3' : 'grid-cols-2')}>
              {tiles.map(({ key, icon: Icon, value, label, large }) => (
                <li
                  key={key}
                  className="flex flex-col rounded-[var(--radius-card)] bg-surface-muted p-4"
                >
                  <span
                    className={cn(
                      'inline-flex size-9 items-center justify-center rounded-full',
                      palette.surface,
                      palette.onSurface,
                    )}
                  >
                    <Icon aria-hidden className="size-4" />
                  </span>
                  <span
                    className={cn(
                      'mt-3 font-bold text-ink',
                      large
                        ? 'font-display text-[1.375rem] leading-tight tracking-[-0.02em] tabular'
                        : 'leading-snug',
                    )}
                  >
                    {value}
                  </span>
                  <span className="mt-1 text-sm leading-snug text-ink-secondary">{label}</span>
                </li>
              ))}
            </ul>
            {opportunity && (
              <p className="mt-3 text-[0.8125rem] leading-relaxed text-ink-muted">
                {opportunity.disclaimer}
              </p>
            )}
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
