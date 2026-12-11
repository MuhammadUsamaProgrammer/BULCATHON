import { Search } from 'lucide-react';
import { useId, useState } from 'react';
import { useSearchParams } from 'react-router';
import { CategoryFilter } from '@/components/event/CategoryFilter';
import { CompetitionCard } from '@/components/event/CompetitionCard';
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
import { useCompetitionEntries } from '@/hooks/useCompetitionEntries';
import { useEventContent } from '@/hooks/useEventContent';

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
              className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-fg-subtle"
            />
            <input
              id={searchId}
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search by name or society"
              className="min-h-11 w-full rounded-full border border-line-strong bg-surface/70 pr-4 pl-10 text-sm text-fg placeholder:text-fg-subtle focus:border-cyan/70"
            />
          </div>
        </div>

        <p role="status" className="mt-6 text-sm text-fg-muted">
          {summary}
        </p>

        {results.length > 0 ? (
          <ul
            aria-label="Competition results"
            className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3"
          >
            {results.map((entry) => (
              <li key={entry.competition.id}>
                <CompetitionCard
                  headingLevel="h2"
                  competition={entry.competition}
                  society={entry.society}
                  djNight={content.djNight}
                  status={entry.status}
                  availability={entry.availability}
                />
              </li>
            ))}
          </ul>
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
