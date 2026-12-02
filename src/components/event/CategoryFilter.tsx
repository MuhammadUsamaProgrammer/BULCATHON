import { CATEGORY_LABELS, type CategoryFilterValue } from '@/domain/content';
import { COMPETITION_CATEGORIES } from '@/domain/types';
import { cn } from '@/lib/cn';
import { CATEGORY_ICONS } from './categories';

const OPTIONS: CategoryFilterValue[] = ['all', ...COMPETITION_CATEGORIES];

/**
 * Toggle-button group for category filtering. Buttons keep stable keys, so
 * keyboard focus stays on the pressed button when results change.
 */
export function CategoryFilter({
  value,
  counts,
  onChange,
}: {
  value: CategoryFilterValue;
  counts: Record<CategoryFilterValue, number>;
  onChange: (value: CategoryFilterValue) => void;
}) {
  return (
    <div role="group" aria-label="Filter by category" className="flex flex-wrap gap-2">
      {OPTIONS.map((option) => {
        const Icon = CATEGORY_ICONS[option];
        const selected = option === value;
        const label = option === 'all' ? 'All' : CATEGORY_LABELS[option];
        return (
          <button
            key={option}
            type="button"
            aria-pressed={selected}
            onClick={() => onChange(option)}
            className={cn(
              'inline-flex min-h-11 items-center gap-2 rounded-full border px-4 text-sm font-semibold transition-colors',
              selected
                ? 'border-brand-ink bg-brand-ink text-white'
                : 'border-control-border/60 bg-surface text-ink hover:border-ink',
            )}
          >
            <Icon aria-hidden className="size-4" />
            {label}
            <span
              className={cn(
                'rounded-full px-1.5 text-xs tabular-nums',
                selected ? 'bg-white/15 text-white' : 'bg-surface-muted text-ink-secondary',
              )}
            >
              {counts[option]}
            </span>
          </button>
        );
      })}
    </div>
  );
}
