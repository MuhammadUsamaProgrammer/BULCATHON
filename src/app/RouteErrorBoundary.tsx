import { Home, RotateCcw } from 'lucide-react';
import { isRouteErrorResponse, useRouteError } from 'react-router';
import { PageMeta } from '@/components/layout/PageMeta';
import { Button, ButtonLink } from '@/components/ui/Button';
import { Container } from '@/components/ui/Container';
import { NotFoundContent } from '@/pages/NotFoundPage';

/** Route-level error element: 404 responses get the branded not-found page. */
export function RouteErrorBoundary() {
  const error = useRouteError();

  if (isRouteErrorResponse(error) && error.status === 404) {
    return (
      <>
        <PageMeta title="Page not found" />
        <NotFoundContent />
      </>
    );
  }

  if (import.meta.env.DEV) {
    console.error(error);
  }

  return (
    <Container className="flex min-h-[60vh] flex-col items-center justify-center py-20 text-center">
      <PageMeta title="Something went wrong" />
      <div role="alert" className="max-w-lg">
        <h1 className="text-3xl font-bold text-fg">Something went wrong</h1>
        <p className="mt-4 text-fg-muted">
          This page hit an unexpected problem. Reloading usually fixes it.
        </p>
      </div>
      <div className="mt-8 flex flex-col gap-3 sm:flex-row">
        <Button
          onClick={() => window.location.reload()}
          leadingIcon={<RotateCcw aria-hidden className="size-4" />}
        >
          Reload page
        </Button>
        <ButtonLink
          to="/"
          variant="secondary"
          leadingIcon={<Home aria-hidden className="size-4" />}
        >
          Back to home
        </ButtonLink>
      </div>
    </Container>
  );
}
