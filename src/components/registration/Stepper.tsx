import { Check } from 'lucide-react';
import type { RegistrationDraft } from '@/domain/registration/request';
import { cn } from '@/lib/cn';
import { isStepSkipped, STEPS, type StepId } from './wizardModel';

/**
 * Progress indicator. Completed steps can be revisited; future steps cannot be
 * skipped to. Skipped steps are labelled rather than hidden.
 */
export function Stepper({
  current,
  draft,
  maxReachedIndex,
  onSelect,
}: {
  current: StepId;
  draft: RegistrationDraft;
  maxReachedIndex: number;
  onSelect: (step: StepId) => void;
}) {
  const currentIndex = STEPS.findIndex((step) => step.id === current);
  const locked = current === 'confirmation';

  return (
    <nav aria-label="Registration progress">
      <p className="mb-3 text-sm text-fg-muted lg:hidden">
        Step {currentIndex + 1} of {STEPS.length}:{' '}
        <span className="font-semibold text-fg">{STEPS[currentIndex]?.title}</span>
      </p>
      <ol className="grid grid-cols-7 gap-1.5 lg:flex lg:flex-col lg:gap-1">
        {STEPS.map((step, index) => {
          const skipped = isStepSkipped(step.id, draft);
          const done = index < currentIndex && !skipped;
          const isCurrent = step.id === current;
          const reachable = !locked && !skipped && index <= maxReachedIndex && !isCurrent;
          const indicator = (
            <span
              aria-hidden
              className={cn(
                'inline-flex size-7 shrink-0 items-center justify-center rounded-full border text-xs font-semibold',
                isCurrent && 'border-transparent bg-action text-white',
                done && 'border-cyan/60 bg-cyan/10 text-cyan',
                !isCurrent && !done && 'border-line-strong text-fg-subtle',
              )}
            >
              {done ? <Check className="size-3.5" /> : index + 1}
            </span>
          );
          const label = (
            <span className="hidden lg:block">
              <span
                className={cn(
                  'block text-sm',
                  isCurrent ? 'font-semibold text-fg' : 'text-fg-muted',
                )}
              >
                {step.title}
              </span>
              {skipped && <span className="block text-xs text-fg-subtle">Not needed</span>}
            </span>
          );
          const srText = `${step.title}${isCurrent ? ' (current step)' : done ? ' (completed)' : skipped ? ' (not needed)' : ''}`;
          return (
            <li key={step.id}>
              {/* Mobile: compact bar segments. Desktop: vertical list. */}
              <span
                aria-hidden
                className={cn(
                  'block h-1.5 rounded-full lg:hidden',
                  isCurrent
                    ? 'bg-brand'
                    : done
                      ? 'bg-cyan/60'
                      : skipped
                        ? 'bg-line'
                        : 'bg-surface-3',
                )}
              />
              {reachable ? (
                <button
                  type="button"
                  onClick={() => onSelect(step.id)}
                  className="sr-only flex min-h-11 items-center gap-3 rounded-lg px-2 text-left hover:bg-surface-2 focus:not-sr-only lg:not-sr-only lg:w-full"
                >
                  {indicator}
                  {label}
                  <span className="sr-only">Go back to {srText}</span>
                </button>
              ) : (
                <span
                  aria-current={isCurrent ? 'step' : undefined}
                  className={cn(
                    'sr-only flex min-h-11 items-center gap-3 px-2 lg:not-sr-only',
                    skipped && 'opacity-60',
                  )}
                >
                  {indicator}
                  {label}
                  <span className="sr-only">{srText}</span>
                </span>
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
