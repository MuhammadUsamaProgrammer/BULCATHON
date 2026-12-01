import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';
import { ErrorState, LoadingState } from '@/components/ui/feedback';
import type { EventContent } from '@/domain/types';
import { useServices } from '@/hooks/useServices';
import type { Result, ServiceError } from '@/services/contracts';
import { EventContentContext, type EventContentContextValue } from './contexts';

type LoadState =
  | { status: 'loading' }
  | { status: 'ready'; content: EventContent }
  | { status: 'error'; error: ServiceError };

function toLoadState(result: Result<EventContent>): LoadState {
  return result.ok
    ? { status: 'ready', content: result.data }
    : { status: 'error', error: result.error };
}

/**
 * Loads published event content once and shares it with the app. Renders a
 * loading or error state instead of children until content is available, so
 * pages never render with missing or fabricated data.
 */
export function EventContentProvider({ children }: { children: ReactNode }) {
  const { content: contentService } = useServices();
  const [state, setState] = useState<LoadState>({ status: 'loading' });

  const load = useCallback(async () => {
    setState(toLoadState(await contentService.getPublicEventContent()));
  }, [contentService]);

  useEffect(() => {
    let active = true;
    const fetchContent = () =>
      void contentService.getPublicEventContent().then((result) => {
        // Keep showing the last good content if a background refresh fails.
        if (active)
          setState((current) =>
            result.ok || current.status !== 'ready' ? toLoadState(result) : current,
          );
      });
    fetchContent();
    const unsubscribe = contentService.subscribe(fetchContent);
    return () => {
      active = false;
      unsubscribe();
    };
  }, [contentService]);

  const value = useMemo<EventContentContextValue | null>(
    () => (state.status === 'ready' ? { content: state.content, reload: load } : null),
    [state, load],
  );

  if (state.status === 'loading') {
    return <LoadingState label="Loading BULCATHON 2026…" className="min-h-dvh" />;
  }

  if (state.status === 'error' || !value) {
    return (
      <main className="flex min-h-dvh items-center justify-center p-6">
        <ErrorState
          title="Event information is unavailable"
          message={state.status === 'error' ? state.error.message : undefined}
          onRetry={() => {
            setState({ status: 'loading' });
            void load();
          }}
        />
      </main>
    );
  }

  return <EventContentContext.Provider value={value}>{children}</EventContentContext.Provider>;
}
