import { Lock } from 'lucide-react';
import { Link } from 'react-router';
import { CategoryArt } from '@/components/event/art/CategoryArt';
import { CATEGORY_ART } from '@/components/event/art/palette';
import { CATEGORY_ICONS } from '@/components/event/categories';
import { FeaturedCompetitionCard } from '@/components/event/FeaturedCompetitionCard';
import { SocietyLogo } from '@/components/event/SocietyLogo';
import {
  CATEGORY_LABELS,
  FEE_BASIS_LABELS,
  findCompetitionGroup,
  getCompetitionPrizePool,
} from '@/domain/content';
import { formatPKR } from '@/domain/money';
import {
  COMPETITION_CATEGORIES,
  type CompetitionCategory,
  type EventContent,
} from '@/domain/types';
import type { CompetitionEntry } from '@/hooks/useCompetitionEntries';
import { cn } from '@/lib/cn';

/**
 * Bento spans per division at desktop width. Startup and Debate each hold one
 * headline competition and are drawn as larger featured cards (F07, F08);
 * Gaming spans the full row so its four formats sit side by side.
 */
const SPANS: Record<CompetitionCategory, string> = {
  tech: 'lg:col-span-7',
  creative: 'lg:col-span-5',
  startup: 'lg:col-span-6',
  debate: 'lg:col-span-6',
  gaming: 'lg:col-span-12',
};

/**
 * One competition in a division. Laid out by its own width (container query),
 * so the same row stacks in the narrow Creative panel and sits side by side
 * in the wider Tech and Gaming panels.
 */
function FormatRow({
  entry,
  wide,
  showSummary,
}: {
  entry: CompetitionEntry;
  wide: boolean;
  showSummary: boolean;
}) {
  const { competition, society, status } = entry;
  const { fee } = competition;
  return (
    <li className={cn('@container relative py-5 first:pt-0 last:pb-0', wide && 'lg:py-0')}>
      <div className="grid gap-x-6 gap-y-3 @lg:grid-cols-[minmax(0,1fr)_auto]">
        <div className="flex min-w-0 gap-3.5">
          {society && <SocietyLogo society={society} size="md" className="size-12" />}
          <div className="min-w-0">
            <h4 className="text-[1.1875rem] leading-snug font-bold tracking-[-0.015em] text-ink">
              <Link
                to={`/competitions/${competition.slug}`}
                className="after:absolute after:inset-0 after:content-[''] hover:text-link"
              >
                {competition.name}
              </Link>
            </h4>
            <p className="mt-1 text-sm text-ink-secondary">
              {society && (
                <>
                  {society.shortName}
                  <span aria-hidden className="px-1.5 text-ink-muted">
                    ·
                  </span>
                </>
              )}
              {competition.entry.label}
            </p>
            {showSummary && (
              <p className="mt-3 text-[0.9375rem] leading-relaxed text-ink-secondary">
                {competition.summary}
              </p>
            )}
            {!status.open && (
              <p className="mt-2 inline-flex items-center gap-1.5 text-sm font-semibold text-ink-secondary">
                <Lock aria-hidden className="size-3.5" />
                Registration closed
              </p>
            )}
          </div>
        </div>
        <dl className="grid grid-cols-2 gap-x-5 self-start text-sm @lg:min-w-[15.5rem]">
          <div>
            <dt className="text-[0.8125rem] text-ink-muted">Fee, BULC / outsiders</dt>
            <dd className="mt-0.5 font-semibold text-ink tabular">
              {formatPKR(fee.bulc.amount)} / {formatPKR(fee.outsider.amount)}
            </dd>
            <dd className="text-xs text-ink-muted">{FEE_BASIS_LABELS[fee.basis]}</dd>
          </div>
          <div>
            <dt className="text-[0.8125rem] text-ink-muted">Prize pool</dt>
            <dd className="mt-0.5 font-semibold text-ink tabular">
              {formatPKR(getCompetitionPrizePool(competition))}
            </dd>
          </div>
        </dl>
      </div>
    </li>
  );
}

function DivisionPanel({
  category,
  entries,
  content,
}: {
  category: CompetitionCategory;
  entries: CompetitionEntry[];
  content: EventContent;
}) {
  const palette = CATEGORY_ART[category];
  const Icon = CATEGORY_ICONS[category];
  const headingId = `division-${category}`;
  const groupId = entries[0]?.competition.groupId;
  const group = groupId ? findCompetitionGroup(content, groupId) : undefined;
  const wide = category === 'gaming';
  // A one-competition panel lets its artwork take the spare height beside a
  // taller neighbour instead of leaving an empty card.
  const single = entries.length === 1;

  return (
    <section
      aria-labelledby={headingId}
      className="flex h-full flex-col overflow-hidden rounded-[var(--radius-feature)] border border-border bg-surface"
    >
      <div
        className={cn(
          'relative h-28 overflow-hidden sm:h-32',
          single && 'lg:h-auto lg:min-h-32 lg:flex-1',
          palette.surface,
        )}
      >
        <CategoryArt category={category} className="opacity-90" />
        <div className={cn('absolute inset-x-5 top-4 sm:inset-x-7', palette.onSurface)}>
          <h3
            id={headingId}
            className="flex items-center gap-2 text-[1.5rem] leading-none font-extrabold tracking-[-0.03em]"
          >
            <Icon aria-hidden className="size-5" />
            {CATEGORY_LABELS[category]}
          </h3>
          <p className="mt-2 text-sm font-semibold tabular">
            {entries.length} {entries.length === 1 ? 'competition' : 'competitions'}
            {group && <span className="font-medium"> · {group.name}</span>}
          </p>
        </div>
      </div>
      <ul
        className={cn(
          'divide-y divide-border p-5 sm:p-7',
          !single && 'flex-1',
          wide && 'lg:grid lg:grid-cols-2 lg:gap-x-12 lg:gap-y-8 lg:divide-y-0',
        )}
      >
        {entries.map((entry) => (
          <FormatRow key={entry.competition.id} entry={entry} wide={wide} showSummary={single} />
        ))}
      </ul>
      {group && group.notes.length > 0 && (
        <p className="border-t border-border px-5 py-4 text-sm text-ink-secondary sm:px-7">
          {group.notes.join(' ')}
        </p>
      )}
    </section>
  );
}

/**
 * Home "divisions" bento: every division with its competitions linked, each
 * showing entry, both fee tiers and the Rs 8,000 prize pool (F05). A division
 * with one featured competition renders it as a large editorial card.
 */
export function DivisionsShowcase({
  content,
  entries,
}: {
  content: EventContent;
  entries: CompetitionEntry[];
}) {
  const divisions = COMPETITION_CATEGORIES.map((category) => ({
    category,
    entries: entries.filter((entry) => entry.competition.category === category),
  })).filter((division) => division.entries.length > 0);

  return (
    <div className="grid grid-cols-1 gap-5 lg:grid-cols-12 lg:gap-6">
      {divisions.map(({ category, entries: divisionEntries }) => {
        const [only] = divisionEntries;
        const featured = divisionEntries.length === 1 && only?.competition.featured;
        return (
          <div key={category} className={SPANS[category]}>
            {featured && only ? (
              <FeaturedCompetitionCard
                competition={only.competition}
                society={only.society}
                status={only.status}
              />
            ) : (
              <DivisionPanel category={category} entries={divisionEntries} content={content} />
            )}
          </div>
        );
      })}
    </div>
  );
}
