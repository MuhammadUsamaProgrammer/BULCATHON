import { Component, type ErrorInfo, type ReactNode } from 'react';

interface State {
  hasError: boolean;
}

/**
 * Last-resort boundary for failures outside the router (providers, bootstrap).
 * Uses plain markup because the design-system context may be unavailable.
 */
export class AppErrorBoundary extends Component<{ children: ReactNode }, State> {
  override state: State = { hasError: false };

  static getDerivedStateFromError(): State {
    return { hasError: true };
  }

  override componentDidCatch(error: Error, info: ErrorInfo) {
    if (import.meta.env.DEV) {
      console.error(error, info.componentStack);
    }
  }

  override render() {
    if (!this.state.hasError) {
      return this.props.children;
    }
    return (
      <main className="flex min-h-dvh flex-col items-center justify-center gap-4 p-6 text-center">
        <h1 className="text-3xl font-bold text-fg">BULCATHON 2026</h1>
        <p role="alert" className="max-w-md text-fg-muted">
          The site couldn’t load. Please refresh the page.
        </p>
        <button
          type="button"
          onClick={() => window.location.reload()}
          className="min-h-11 rounded-lg border border-line-strong px-5 font-semibold text-fg hover:border-cyan"
        >
          Refresh
        </button>
      </main>
    );
  }
}
