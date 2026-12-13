import { UserMinus, UserPlus } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { TextField } from '@/components/ui/form';
import { Notice } from '@/components/ui/Notice';
import { useServices } from '@/hooks/useServices';
import type { ViewerAccount } from '@/services/contracts/admin';

/**
 * Super admin only (the server refuses everyone else): grant or remove the
 * read-only viewer role for accounts created in Firebase Authentication.
 */
export function ViewerAccess() {
  const { admin } = useServices();
  const list = admin.listViewers?.bind(admin);
  const grant = admin.grantViewer?.bind(admin);
  const revoke = admin.revokeViewer?.bind(admin);
  const [viewers, setViewers] = useState<ViewerAccount[] | null>(null);
  const [email, setEmail] = useState('');
  const [error, setError] = useState<string | undefined>();
  const [message, setMessage] = useState<{ tone: 'success' | 'danger'; text: string } | null>(null);
  const [busy, setBusy] = useState(false);

  const [version, setVersion] = useState(0);
  const reload = () => setVersion((value) => value + 1);

  useEffect(() => {
    if (!admin.listViewers) return;
    let active = true;
    void admin.listViewers().then((result) => {
      if (!active) return;
      if (result.ok) setViewers(result.data);
      else setMessage({ tone: 'danger', text: result.error.message });
    });
    return () => {
      active = false;
    };
  }, [admin, version]);

  if (!list || !grant || !revoke) return null;

  return (
    <Card className="space-y-5 p-6">
      <div className="space-y-1">
        <h2 className="text-lg font-semibold text-fg">Read-only viewers</h2>
        <p className="text-sm text-fg-muted">
          Committee members who may view registrations without changing anything. Create the account
          first in Firebase console → Authentication → Users (email and password), then add its
          email here. Viewers see masked contact, CNIC and payment details, and no screenshots,
          exports, discount codes or settings.
        </p>
      </div>

      <form
        noValidate
        className="flex flex-col gap-3 sm:flex-row sm:items-end"
        onSubmit={(event) => {
          event.preventDefault();
          if (!email.trim()) {
            setError('Enter the viewer’s email address.');
            return;
          }
          setBusy(true);
          setError(undefined);
          setMessage(null);
          void grant(email).then((result) => {
            setBusy(false);
            if (result.ok) {
              setEmail('');
              setMessage({
                tone: 'success',
                text: `${result.data.email ?? 'The account'} now has read-only access.`,
              });
              reload();
            } else {
              setError(result.error.fieldErrors?.email);
              setMessage({ tone: 'danger', text: result.error.message });
            }
          });
        }}
      >
        <TextField
          path="viewerEmail"
          label="Viewer email"
          type="email"
          autoComplete="off"
          value={email}
          onValueChange={setEmail}
          error={error}
          className="sm:flex-1"
        />
        <Button
          type="submit"
          disabled={busy}
          leadingIcon={<UserPlus aria-hidden className="size-4" />}
        >
          Grant read-only access
        </Button>
      </form>

      <div role="status" aria-live="polite">
        {message && <Notice tone={message.tone}>{message.text}</Notice>}
      </div>

      {viewers === null ? (
        <p className="text-sm text-fg-muted">Loading viewers…</p>
      ) : viewers.length === 0 ? (
        <p className="text-sm text-fg-muted">No viewers yet.</p>
      ) : (
        <ul className="divide-y divide-line rounded-xl border border-line">
          {viewers.map((viewer) => (
            <li
              key={viewer.uid}
              className="flex flex-col gap-2 p-4 sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="min-w-0 text-sm">
                <p className="truncate font-medium text-fg">{viewer.email ?? viewer.uid}</p>
                <p className="text-fg-subtle">
                  {viewer.disabled ? 'Account disabled · ' : ''}
                  {viewer.lastSignIn ? `Last sign-in ${viewer.lastSignIn}` : 'Never signed in'}
                </p>
              </div>
              <Button
                variant="secondary"
                size="sm"
                disabled={busy}
                leadingIcon={<UserMinus aria-hidden className="size-4" />}
                onClick={() => {
                  if (!window.confirm(`Remove read-only access for ${viewer.email ?? viewer.uid}?`))
                    return;
                  setBusy(true);
                  void revoke(viewer.uid).then((result) => {
                    setBusy(false);
                    setMessage(
                      result.ok
                        ? { tone: 'success', text: 'Access removed and the account signed out.' }
                        : { tone: 'danger', text: result.error.message },
                    );
                    reload();
                  });
                }}
              >
                Remove access
              </Button>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}
