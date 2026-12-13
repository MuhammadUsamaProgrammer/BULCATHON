import { RotateCcw, Save } from 'lucide-react';
import { useCallback, useEffect, useId, useState } from 'react';
import { ViewerAccess } from '@/components/admin/ViewerAccess';
import { PageMeta } from '@/components/layout/PageMeta';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { ErrorState, LoadingState } from '@/components/ui/feedback';
import { CheckboxField } from '@/components/ui/form';
import { Notice } from '@/components/ui/Notice';
import {
  isoToKarachiLocal,
  karachiLocalToIso,
  type RegistrationSettingsUpdate,
} from '@/domain/admin/settings';
import { useAdminQuery } from '@/hooks/useAdminQuery';
import { useAvailability } from '@/hooks/useAvailability';
import { useEventContent } from '@/hooks/useEventContent';
import { useServices } from '@/hooks/useServices';

const inputClass =
  'min-h-11 rounded-[var(--radius-control)] border bg-surface/80 px-3 text-sm text-fg aria-[invalid=true]:border-danger/70';

export function AdminSettingsPage() {
  const { admin, demo } = useServices();
  const { content } = useEventContent();
  const availability = useAvailability();
  const load = useCallback(() => admin.getRegistrationSettings(), [admin]);
  const saved = useAdminQuery(load);
  const deadlineId = useId();

  const [form, setForm] = useState<RegistrationSettingsUpdate | null>(null);
  const [deadlineLocal, setDeadlineLocal] = useState('');
  const [capText, setCapText] = useState<Record<string, string>>({});
  const [deadlineText, setDeadlineText] = useState<Record<string, string>>({});
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [message, setMessage] = useState<{ tone: 'success' | 'danger'; text: string } | null>(null);
  const [dirty, setDirty] = useState(false);

  // Initialise (or refresh, when not editing) the form from saved settings.
  useEffect(() => {
    if (saved.status !== 'ready' || dirty) return;
    // Mirrors external state into an editable draft.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setForm(structuredClone(saved.data));
    setDeadlineLocal(isoToKarachiLocal(saved.data.deadline));
    setDeadlineText(
      Object.fromEntries(
        Object.entries(saved.data.competitions).map(([id, settings]) => [
          id,
          isoToKarachiLocal(settings?.deadline ?? null),
        ]),
      ),
    );
    setCapText(
      Object.fromEntries(
        Object.entries(saved.data.competitions).map(([id, settings]) => [
          id,
          settings?.cap === null || !settings ? '' : String(settings.cap),
        ]),
      ),
    );
  }, [saved, dirty]);

  if (saved.status === 'loading' && !form) return <LoadingState label="Loading settings…" />;
  if (saved.status === 'error' && !form) return <ErrorState message={saved.error.message} />;
  if (!form) return null;

  const edit = (patch: Partial<RegistrationSettingsUpdate>) => {
    setForm({ ...form, ...patch });
    setDirty(true);
    setMessage(null);
  };

  const save = async () => {
    const nextErrors: Record<string, string> = {};
    let deadline: string | null = null;
    if (deadlineLocal) {
      deadline = karachiLocalToIso(deadlineLocal);
      if (!deadline) nextErrors.deadline = 'Enter a valid date and time.';
    }
    const competitions = { ...form.competitions };
    for (const competition of content.competitions) {
      const text = (capText[competition.id] ?? '').trim();
      let current = competitions[competition.id] ?? { registrationOpen: true, cap: null };
      const localDeadline = deadlineText[competition.id] ?? '';
      const competitionDeadline = localDeadline ? karachiLocalToIso(localDeadline) : null;
      if (localDeadline && !competitionDeadline) {
        nextErrors[`deadline.${competition.id}`] = 'Enter a valid date and time.';
      }
      current = { ...current, deadline: competitionDeadline };
      if (text === '') {
        competitions[competition.id] = { ...current, cap: null };
      } else if (/^\d+$/.test(text)) {
        competitions[competition.id] = { ...current, cap: Number(text) };
      } else {
        nextErrors[`cap.${competition.id}`] = 'Use a whole number, or leave empty for no cap.';
      }
    }
    if (Object.keys(nextErrors).length) {
      setErrors(nextErrors);
      return;
    }
    const result = await admin.updateRegistrationSettings({ ...form, deadline, competitions });
    if (!result.ok) {
      setErrors(result.error.fieldErrors ?? {});
      setMessage({ tone: 'danger', text: result.error.message });
      return;
    }
    setErrors({});
    setDirty(false);
    setMessage({
      tone: 'success',
      text: 'Settings saved. The public site and registration form now use them.',
    });
  };

  return (
    <div className="space-y-8">
      <PageMeta title="Registration settings" />
      <div className="space-y-3">
        <h1 className="text-3xl font-bold">Settings</h1>
        {demo && (
          <Notice tone="demo" title="Demo settings">
            Changes apply to this tab’s demo state only and reset when the page reloads.
          </Notice>
        )}
      </div>

      <form
        noValidate
        className="space-y-8"
        onSubmit={(event) => {
          event.preventDefault();
          void save();
        }}
      >
        <Card className="space-y-6 p-6">
          <h2 className="text-xl font-semibold text-fg">Registration window</h2>
          <CheckboxField
            path="globalOpen"
            label="Accept registrations"
            description="Turning this off closes registration for every competition and DJ Night tickets."
            checked={form.globalOpen}
            onChange={(globalOpen) => edit({ globalOpen })}
          />
          <div className="space-y-1.5">
            <label htmlFor={deadlineId} className="block text-sm font-medium text-fg">
              Registration deadline (Pakistan time, PKT)
            </label>
            <div className="flex flex-wrap gap-3">
              <input
                id={deadlineId}
                type="datetime-local"
                value={deadlineLocal}
                aria-invalid={Boolean(errors.deadline)}
                aria-describedby={`${deadlineId}-hint${errors.deadline ? ` ${deadlineId}-error` : ''}`}
                onChange={(event) => {
                  setDeadlineLocal(event.target.value);
                  setDirty(true);
                }}
                className={`${inputClass} border-line-strong`}
              />
              <Button
                variant="ghost"
                size="sm"
                onClick={() => {
                  setDeadlineLocal('');
                  setDirty(true);
                }}
              >
                Clear deadline
              </Button>
            </div>
            <p id={`${deadlineId}-hint`} className="text-xs text-fg-subtle">
              Leave empty while the deadline is not confirmed. Registration closes automatically at
              this time.
            </p>
            {errors.deadline && (
              <p id={`${deadlineId}-error`} className="text-sm text-danger">
                {errors.deadline}
              </p>
            )}
          </div>
        </Card>

        <Card className="overflow-hidden">
          <div className="p-6 pb-3">
            <h2 className="text-xl font-semibold text-fg">Competitions</h2>
            <p className="mt-1 text-sm text-fg-muted">
              Close individual competitions or set seat caps. A cap cannot be lower than the entries
              already holding seats (pending + confirmed). Leave the cap empty for no limit.
            </p>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[40rem] text-sm">
              <caption className="sr-only">Registration settings per competition</caption>
              <thead className="bg-surface-2/70 text-left text-xs text-fg-subtle">
                <tr>
                  <th scope="col" className="px-6 py-2 font-medium">
                    Competition
                  </th>
                  <th scope="col" className="px-3 py-2 font-medium">
                    Open
                  </th>
                  <th scope="col" className="px-3 py-2 font-medium">
                    Holding seats
                  </th>
                  <th scope="col" className="px-3 py-2 font-medium">
                    Deadline (PKT)
                  </th>
                  <th scope="col" className="px-6 py-2 font-medium">
                    Cap
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {content.competitions.map((competition) => {
                  const settings = form.competitions[competition.id] ?? {
                    registrationOpen: true,
                    cap: null,
                  };
                  const seats = availability.byId[competition.id];
                  const capId = `cap-${competition.id}`;
                  const capError = errors[`cap.${competition.id}`];
                  const deadlineError = errors[`deadline.${competition.id}`];
                  const competitionDeadlineId = `deadline-${competition.id}`;
                  return (
                    <tr key={competition.id}>
                      <th scope="row" className="px-6 py-3 text-left font-medium text-fg">
                        {competition.name}
                      </th>
                      <td className="px-3 py-3">
                        <input
                          type="checkbox"
                          aria-label={`Registration open for ${competition.name}`}
                          checked={settings.registrationOpen}
                          onChange={(event) =>
                            edit({
                              competitions: {
                                ...form.competitions,
                                [competition.id]: {
                                  ...settings,
                                  registrationOpen: event.target.checked,
                                },
                              },
                            })
                          }
                          className="size-5 accent-violet"
                        />
                      </td>
                      <td className="px-3 py-3 text-fg-muted tabular-nums">
                        {seats ? seats.pending + seats.confirmed : '—'}
                      </td>
                      <td className="px-3 py-3">
                        <label htmlFor={competitionDeadlineId} className="sr-only">
                          Registration deadline for {competition.name} (PKT)
                        </label>
                        <input
                          id={competitionDeadlineId}
                          type="datetime-local"
                          value={deadlineText[competition.id] ?? ''}
                          aria-invalid={Boolean(deadlineError)}
                          aria-describedby={
                            deadlineError ? `${competitionDeadlineId}-error` : undefined
                          }
                          onChange={(event) => {
                            setDeadlineText({
                              ...deadlineText,
                              [competition.id]: event.target.value,
                            });
                            setDirty(true);
                          }}
                          className={`${inputClass} border-line-strong`}
                        />
                        {deadlineError && (
                          <p
                            id={`${competitionDeadlineId}-error`}
                            className="mt-1 max-w-56 text-xs text-danger"
                          >
                            {deadlineError}
                          </p>
                        )}
                      </td>
                      <td className="px-6 py-3">
                        <label htmlFor={capId} className="sr-only">
                          Seat cap for {competition.name}
                        </label>
                        <input
                          id={capId}
                          inputMode="numeric"
                          value={capText[competition.id] ?? ''}
                          placeholder="No cap"
                          aria-invalid={Boolean(capError)}
                          aria-describedby={capError ? `${capId}-error` : undefined}
                          onChange={(event) => {
                            setCapText({ ...capText, [competition.id]: event.target.value });
                            setDirty(true);
                          }}
                          className={`${inputClass} w-28 border-line-strong`}
                        />
                        {capError && (
                          <p id={`${capId}-error`} className="mt-1 max-w-56 text-xs text-danger">
                            {capError}
                          </p>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </Card>

        <div className="flex flex-wrap items-center gap-3">
          <Button type="submit" leadingIcon={<Save aria-hidden className="size-4" />}>
            Save settings
          </Button>
          {dirty && (
            <Button variant="ghost" onClick={() => setDirty(false)}>
              Discard changes
            </Button>
          )}
        </div>
        <div role="status" aria-live="polite">
          {message && <Notice tone={message.tone}>{message.text}</Notice>}
        </div>
      </form>

      <Card className="space-y-3 p-6">
        <h2 className="text-xl font-semibold text-fg">Clash groups</h2>
        {content.clashGroups.map((group) => (
          <div key={group.id} className="text-sm">
            <p className="font-medium text-fg">
              {group.label}{' '}
              {!group.confirmed && <span className="text-warning">(provisional)</span>}
            </p>
            <p className="text-fg-muted">{group.description}</p>
            <p className="mt-1 text-fg-subtle">
              {group.competitionIds.length} competitions in this group.
            </p>
          </div>
        ))}
        <p className="text-sm text-fg-subtle">
          Clash groups change only once the run-of-show is confirmed, with a plan for existing
          registrations.
        </p>
      </Card>

      <Card className="space-y-3 p-6">
        <h2 className="text-xl font-semibold text-fg">Event content</h2>
        <p className="text-sm text-fg-muted">
          Competitions, fees, prizes, societies, sessions and FAQs come from one canonical data file
          (<code className="font-mono text-fg">src/data/eventContent.ts</code>) that every page
          reads, so editing it updates the whole site without touching page code. Phase 2 adds
          validated editing here.
        </p>
        {demo && (
          <Button
            variant="secondary"
            size="sm"
            onClick={() => {
              demo.reset();
              setDirty(false);
              setMessage({
                tone: 'success',
                text: 'Demo data reset to the initial synthetic state.',
              });
            }}
            leadingIcon={<RotateCcw aria-hidden className="size-4" />}
          >
            Reset demo data
          </Button>
        )}
      </Card>
      <ViewerAccess />
    </div>
  );
}
