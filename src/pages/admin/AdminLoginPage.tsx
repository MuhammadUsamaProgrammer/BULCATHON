import { ArrowLeft, LogIn } from 'lucide-react';
import { useState } from 'react';
import { Link, Navigate, useLocation } from 'react-router';
import { PageMeta } from '@/components/layout/PageMeta';
import { Wordmark } from '@/components/layout/Wordmark';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { TextField } from '@/components/ui/form';
import { Notice } from '@/components/ui/Notice';
import { useAdminSession } from '@/hooks/useAdminSession';
import { useEventContent } from '@/hooks/useEventContent';
import { useServices } from '@/hooks/useServices';

function safeReturnPath(state: unknown): string {
  const from = (state as { from?: unknown } | null)?.from;
  return typeof from === 'string' && from.startsWith('/admin') && !from.startsWith('/admin/login')
    ? from
    : '/admin';
}

/**
 * Phase 1 demo sign-in. There are no credentials: it opens a labelled demo
 * session over synthetic data. It must never be deployed as authentication.
 */
export function AdminLoginPage() {
  const { content } = useEventContent();
  const { auth } = useServices();
  const session = useAdminSession();
  const location = useLocation();
  const [busy, setBusy] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const signIn = auth.signIn?.bind(auth);

  if (session) {
    return <Navigate to={safeReturnPath(location.state)} replace />;
  }

  return (
    <main className="flex min-h-dvh items-center justify-center p-4">
      <PageMeta title="Organizer sign-in" />
      <Card className="w-full max-w-md space-y-6 p-8">
        <Wordmark edition={content.event.edition} className="text-xl" />
        <h1 className="text-2xl font-bold">Organizer sign-in</h1>
        {signIn ? (
          <form
            noValidate
            className="space-y-4"
            onSubmit={(event) => {
              event.preventDefault();
              if (!email.trim() || !password) {
                setError('Enter your organizer email and password.');
                return;
              }
              setBusy(true);
              setError(null);
              void signIn(email, password).then((result) => {
                setBusy(false);
                if (!result.ok) setError(result.error.message);
              });
            }}
          >
            <TextField
              path="email"
              label="Email"
              type="email"
              autoComplete="username"
              value={email}
              onValueChange={setEmail}
            />
            <TextField
              path="password"
              label="Password"
              type="password"
              autoComplete="current-password"
              value={password}
              onValueChange={setPassword}
            />
            <div role="status" aria-live="polite">
              {error && <Notice tone="danger">{error}</Notice>}
            </div>
            <Button
              type="submit"
              fullWidth
              disabled={busy}
              leadingIcon={<LogIn aria-hidden className="size-4" />}
            >
              {busy ? 'Signing in…' : 'Sign in'}
            </Button>
          </form>
        ) : (
          <>
            <Notice tone="demo" title="Demo only — not real authentication">
              This opens a demonstration organizer console with synthetic data. Real sign-in with
              approved organizer accounts arrives with the Firebase integration.
            </Notice>
            <Button
              fullWidth
              disabled={busy}
              onClick={() => {
                setBusy(true);
                void auth.signInDemo().finally(() => setBusy(false));
              }}
              leadingIcon={<LogIn aria-hidden className="size-4" />}
            >
              Continue as demo organizer
            </Button>
          </>
        )}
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
