import { Search } from 'lucide-react';
import { useId, useState } from 'react';
import { useSearchParams } from 'react-router';
import { CategoryFilter } from '@/components/event/CategoryFilter';
import { CATEGORY_ART } from '@/components/event/art/palette';
import { CATEGORY_ICONS } from '@/components/event/categories';
import { CompetitionCard } from '@/components/event/CompetitionCard';
import { FeaturedCompetitionCard } from '@/components/event/FeaturedCompetitionCard';
import { PageHeader } from '@/components/layout/PageHeader';
import { PageMeta } from '@/components/layout/PageMeta';
import { Button } from '@/components/ui/Button';
import { Container } from '@/components/ui/Container';
import { EmptyState } from '@/components/ui/feedback';
import {
  CATEGORY_LABELS,
  type CategoryFilterValue,
  countCompetitionsByCategory,
  matchesCompetitionSearch,
  parseCategoryFilter,
} from '@/domain/content';
import { COMPETITION_CATEGORIES } from '@/domain/types';
import { useCompetitionEntries } from '@/hooks/useCompetitionEntries';
import { useEventContent } from '@/hooks/useEventContent';
import { cn } from '@/lib/cn';

export function CompetitionsPage() {
  const { content } = useEventContent();
  const entries = useCompetitionEntries();
  const [searchParams, setSearchParams] = useSearchParams();
  const [query, setQuery] = useState('');
  const searchId = useId();

  const category = parseCategoryFilter(searchParams.get('category'));
  const counts = countCompetitionsByCategory(entries.map((entry) => entry.competition));
  const results = entries.filter(
    (entry) =>
      (category === 'all' || entry.competition.category === category) &&
      matchesCompetitionSearch(entry.competition, entry.society, query),
  );

  const setCategory = (next: CategoryFilterValue) => {
    setSearchParams(
      (current) => {
        const params = new URLSearchParams(current);
        if (next === 'all') params.delete('category');
        else params.set('category', next);
        return params;
      },
      { replace: true, preventScrollReset: true },
    );
  };

  // Grouped by division, in the brief's order; filtering and search apply first.
  const groups = COMPETITION_CATEGORIES.map((division) => ({
    category: division,
    entries: results.filter((entry) => entry.competition.category === division),
  })).filter((group) => group.entries.length > 0);

  const scope = category === 'all' ? 'all categories' : CATEGORY_LABELS[category];
  const summary = `Showing ${results.length} ${results.length === 1 ? 'competition' : 'competitions'} in ${scope}${query.trim() ? ` matching “${query.trim()}”` : ''}.`;

  return (
    <>
      <PageMeta
        title="Competitions"
        description={`All ${counts.all} BULCATHON 2026 competitions with fees, prizes and formats.`}
      />
      <PageHeader
        eyebrow="Compete"
        title="Competitions"
        description={`${counts.all} competitions in 5 divisions: tech, creative, startup, debate and gaming. Competitions run in parallel, so you can enter one per time slot.`}
      />
      <Container className="py-12">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <CategoryFilter value={category} counts={counts} onChange={setCategory} />
          <div className="relative w-full lg:max-w-xs">
            <label htmlFor={searchId} className="sr-only">
              Search competitions
            </label>
            <Search
              aria-hidden
              className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-ink-muted"
            />
            <input
              id={searchId}
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search by name or society"
              className="min-h-11 w-full rounded-full border border-line-strong bg-surface/70 pr-4 pl-10 text-sm text-fg placeholder:text-ink-muted focus:border-cyan/70"
            />
          </div>
        </div>

        <p role="status" className="mt-6 text-sm text-ink-secondary">
          {summary}
        </p>

        {results.length > 0 ? (
          <div
            role="region"
            aria-label="Competition results"
            className="mt-8 grid gap-x-6 gap-y-14 lg:grid-cols-2"
          >
            {groups.map(({ category: division, entries: divisionEntries }) => {
              const [only] = divisionEntries;
              const featured =
                divisionEntries.length === 1 && only?.competition.featured ? only : null;
              const Icon = CATEGORY_ICONS[division];
              return (
                <section
                  key={division}
                  aria-labelledby={`division-${division}`}
                  className={cn(!featured && 'lg:col-span-2')}
                >
                  <h2
                    id={`division-${division}`}
                    className="flex items-center gap-3 text-[1.75rem] font-bold tracking-[-0.025em] text-ink"
                  >
                    <span
                      aria-hidden
                      className={cn(
                        'inline-flex size-10 items-center justify-center rounded-full',
                        CATEGORY_ART[division].surface,
                        CATEGORY_ART[division].onSurface,
                      )}
                    >
                      <Icon className="size-5" />
                    </span>
                    {CATEGORY_LABELS[division]}
                    <span className="text-base font-semibold text-ink-muted tabular">
                      {divisionEntries.length}
                    </span>
                  </h2>
                  {featured ? (
                    <div className="mt-5" data-competition-id={featured.competition.id}>
                      <FeaturedCompetitionCard
                        competition={featured.competition}
                        society={featured.society}
                        status={featured.status}
                      />
                    </div>
                  ) : (
                    <ul className="mt-5 grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                      {divisionEntries.map((entry) => (
                        <li key={entry.competition.id} data-competition-id={entry.competition.id}>
                          <CompetitionCard
                            competition={entry.competition}
                            society={entry.society}
                            djNight={content.djNight}
                            status={entry.status}
                            availability={entry.availability}
                          />
                        </li>
                      ))}
                    </ul>
                  )}
                </section>
              );
            })}
          </div>
        ) : (
          <EmptyState
            className="mt-6"
            title="No competitions match"
            message="Try another category or clear your search."
            action={
              <Button
                variant="secondary"
                size="sm"
                onClick={() => {
                  setQuery('');
                  setCategory('all');
                }}
              >
                Show all competitions
              </Button>
            }
          />
        )}
      </Container>
    </>
  );
}
