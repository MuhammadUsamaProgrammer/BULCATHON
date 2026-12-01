import { ArrowRight, Home } from 'lucide-react';
import { PageMeta } from '@/components/layout/PageMeta';
import { ButtonLink } from '@/components/ui/Button';
import { Container } from '@/components/ui/Container';

export function NotFoundContent() {
  return (
    <Container className="flex min-h-[60vh] flex-col items-center justify-center py-20 text-center">
      <p
        aria-hidden
        className="text-gradient font-display text-8xl font-bold tracking-tight sm:text-9xl"
      >
        404
      </p>
      <h1 className="mt-6 text-3xl font-bold text-fg sm:text-4xl">Page not found</h1>
      <p className="mt-4 max-w-md text-fg-muted">
        The page you were looking for doesn’t exist or may have moved.
      </p>
      <div className="mt-8 flex flex-col gap-3 sm:flex-row">
        <ButtonLink to="/" leadingIcon={<Home aria-hidden className="size-4" />}>
          Back to home
        </ButtonLink>
        <ButtonLink
          to="/competitions"
          variant="secondary"
          trailingIcon={<ArrowRight aria-hidden className="size-4" />}
        >
          Explore competitions
        </ButtonLink>
      </div>
    </Container>
  );
}

export function NotFoundPage() {
  return (
    <>
      <PageMeta title="Page not found" />
      <NotFoundContent />
    </>
  );
}
