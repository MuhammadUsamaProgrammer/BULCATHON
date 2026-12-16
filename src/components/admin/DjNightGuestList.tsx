import { useCallback, useState } from 'react';
import { Link } from 'react-router';
import { Card } from '@/components/ui/Card';
import { ErrorState, LoadingState } from '@/components/ui/feedback';
import { useAdminQuery } from '@/hooks/useAdminQuery';
import { useEventContent } from '@/hooks/useEventContent';
import { useServices } from '@/hooks/useServices';
import { displayCnic } from '@/domain/registration/cnic';
import type { DjNightGuestRow } from '@/services/contracts/admin';

const TICKET_LABELS: Record<DjNightGuestRow['ticket'], string> = {
  included: 'Included',
  addon: 'Add-on',
  standalone: 'Standalone ticket',
};

/**
 * The DJ Night guest list on screen: everyone admitted through a verified
 * registration, each person once. Contact details and CNICs arrive masked for
 * read-only viewers; the server decides. Loaded only once the section is
 * opened, so a dashboard visit does not fetch it.
 */
export function DjNightGuestList() {
  const { admin } = useServices();
  const { content } = useEventContent();
  const load = useCallback(
    () =>
      admin.getDjNightGuests
        ? admin.getDjNightGuests()
        : Promise.resolve({ ok: true as const, data: [] }),
    [admin],
  );
  const [open, setOpen] = useState(false);
  const guests = useAdminQuery(load, { enabled: open });
  if (!admin.getDjNightGuests) return null;

  const competitionName = (id: string | null) =>
    id ? (content.competitions.find((c) => c.id === id)?.shortName ?? id) : 'DJ Night ticket only';

  return (
    <Card className="overflow-hidden">
      <details onToggle={(event) => setOpen(event.currentTarget.open)}>
        <summary className="flex min-h-11 cursor-pointer flex-wrap items-center justify-between gap-2 p-5 font-semibold text-fg">
          <span>DJ Night guest list</span>
          <span className="text-sm font-normal text-fg-muted">
            {guests.data
              ? `${guests.data.length} verified guests`
              : open
                ? 'Loading…'
                : 'Open to load'}
          </span>
        </summary>
        {guests.status === 'loading' && !guests.data ? (
          <LoadingState label="Loading guest list…" className="min-h-24" />
        ) : guests.status === 'error' && !guests.data ? (
          <ErrorState message={guests.error.message} />
        ) : guests.data && guests.data.length === 0 ? (
          <p className="px-5 pb-5 text-sm text-fg-muted">No verified DJ Night guests yet.</p>
        ) : (
          <div className="max-h-[28rem] overflow-auto border-t border-line">
            <table className="w-full min-w-[48rem] text-sm">
              <caption className="sr-only">DJ Night guests from verified registrations</caption>
              <thead className="sticky top-0 bg-surface-2 text-left text-xs text-fg-subtle">
                <tr>
                  <th scope="col" className="px-4 py-2 font-medium">
                    Name
                  </th>
                  <th scope="col" className="px-3 py-2 font-medium">
                    CNIC
                  </th>
                  <th scope="col" className="px-3 py-2 font-medium">
                    Ticket
                  </th>
                  <th scope="col" className="px-3 py-2 font-medium">
                    Through
                  </th>
                  <th scope="col" className="px-4 py-2 font-medium">
                    Contact
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {guests.data?.map((guest) => (
                  <tr key={`${guest.registrationId}-${guest.name}-${guest.role}`}>
                    <th scope="row" className="px-4 py-2 text-left font-medium text-fg">
                      {guest.name}
                      {guest.role === 'team member' && (
                        <span className="block text-xs font-normal text-fg-subtle">
                          Team member
                        </span>
                      )}
                    </th>
                    <td className="px-3 py-2 font-mono text-xs whitespace-nowrap">
                      {displayCnic(guest.cnic)}
                    </td>
                    <td className="px-3 py-2">{TICKET_LABELS[guest.ticket]}</td>
                    <td className="px-3 py-2">
                      <Link
                        to={`/admin/registrations/${guest.registrationId}`}
                        className="font-mono text-xs text-link underline-offset-2 hover:underline"
                      >
                        {guest.registrationId}
                      </Link>
                      <span className="block text-xs text-fg-subtle">
                        {competitionName(guest.competitionId)}
                      </span>
                    </td>
                    <td className="px-4 py-2 text-fg-muted">
                      {guest.email}
                      <span className="block">{guest.phone}</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </details>
    </Card>
  );
}
