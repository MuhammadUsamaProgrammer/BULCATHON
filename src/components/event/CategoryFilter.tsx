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
              'inline-flex min-h-11 items-center gap-2 rounded-full border px-4 text-sm font-medium transition-colors',
              selected
                ? 'border-transparent bg-action text-white shadow-[0_6px_24px_-10px_rgb(144_56_240/0.8)]'
                : 'border-line-strong bg-surface/60 text-fg-muted hover:border-cyan/60 hover:text-fg',
            )}
          >
            <Icon aria-hidden className="size-4" />
            {label}
            <span
              className={cn(
                'rounded-full px-1.5 text-xs tabular-nums',
                selected ? 'bg-white/20 text-white' : 'bg-surface-3 text-fg-subtle',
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
