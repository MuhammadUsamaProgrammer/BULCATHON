import { LoaderCircle, RotateCcw, SearchX } from 'lucide-react';
import type { ReactNode } from 'react';
import { cn } from '@/lib/cn';
import { Button } from './Button';

export function LoadingState({
  label = 'Loading…',
  className,
}: {
  label?: string;
  className?: string;
}) {
  return (
    <div
      role="status"
      aria-live="polite"
      className={cn(
        'flex min-h-[40vh] flex-col items-center justify-center gap-3 text-fg-muted',
        className,
      )}
    >
      <LoaderCircle
        aria-hidden
        className="size-8 animate-spin text-cyan motion-reduce:animate-none"
      />
      <p>{label}</p>
    </div>
  );
}

export function ErrorState({
  title = 'Something went wrong',
  message,
  onRetry,
  className,
}: {
  title?: string;
  message?: ReactNode;
  onRetry?: () => void;
  className?: string;
}) {
  return (
    <div
      role="alert"
      className={cn(
        'mx-auto flex max-w-lg flex-col items-center gap-4 rounded-[var(--radius-card)] border border-danger/40 bg-danger/5 p-8 text-center',
        className,
      )}
    >
      <h2 className="text-xl font-semibold text-fg">{title}</h2>
      {message && <div className="text-fg-muted">{message}</div>}
      {onRetry && (
        <Button
          variant="secondary"
          onClick={onRetry}
          leadingIcon={<RotateCcw aria-hidden className="size-4" />}
        >
          Try again
        </Button>
      )}
    </div>
  );
}

export function EmptyState({
  title,
  message,
  action,
  className,
}: {
  title: string;
  message?: ReactNode;
  action?: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        'flex flex-col items-center gap-3 rounded-[var(--radius-card)] border border-dashed border-line-strong p-10 text-center',
        className,
      )}
    >
      <SearchX aria-hidden className="size-8 text-fg-subtle" />
      <p className="font-semibold text-fg">{title}</p>
      {message && <div className="text-sm text-fg-muted">{message}</div>}
      {action}
    </div>
  );
}
