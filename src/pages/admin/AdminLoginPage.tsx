import { ArrowLeft } from 'lucide-react';
import { Link } from 'react-router';
import { PageMeta } from '@/components/layout/PageMeta';
import { Wordmark } from '@/components/layout/Wordmark';
import { Card } from '@/components/ui/Card';
import { Notice } from '@/components/ui/Notice';
import { useEventContent } from '@/hooks/useEventContent';

export function AdminLoginPage() {
  const { content } = useEventContent();

  return (
    <main className="flex min-h-dvh items-center justify-center p-4">
      <PageMeta title="Organizer sign-in" />
      <Card className="w-full max-w-md space-y-6 p-8">
        <Wordmark edition={content.event.edition} className="text-xl" />
        <h1 className="text-2xl font-bold">Organizer sign-in</h1>
        <Notice tone="demo" title="Demo only">
          This sign-in is a non-production demo and does not provide real authentication.
        </Notice>
        <p className="text-sm text-fg-muted">The demo sign-in form is coming soon.</p>
        <Link
          to="/"
          className="inline-flex min-h-11 items-center gap-2 text-sm text-fg-muted hover:text-fg"
        >
          <ArrowLeft aria-hidden className="size-4" />
          Back to site
        </Link>
      </Card>
    </main>
  );
}
