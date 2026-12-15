import { ChevronLeft, ChevronRight, Download, RefreshCw, Search } from 'lucide-react';
import { useCallback, useEffect, useId, useState } from 'react';
import { Link } from 'react-router';
import { DjNightGuestList } from '@/components/admin/DjNightGuestList';
import { StatusBadge } from '@/components/admin/StatusBadge';
import { SeatIndicator } from '@/components/event/SeatIndicator';
import { PageMeta } from '@/components/layout/PageMeta';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { EmptyState, ErrorState, LoadingState } from '@/components/ui/feedback';
import { Notice } from '@/components/ui/Notice';
import {
  DEFAULT_QUERY,
  type CompetitionFilter,
  type DjTicketFilter,
  type RegistrationQuery,
  type RegistrationSort,
  type StatusFilter,
} from '@/domain/admin/registrations';
import { DJ_TICKET_LABELS, type ExportScope, formatPktTimestamp } from '@/domain/admin/export';
import { AFFILIATION_LABELS } from '@/domain/feeDisplay';
import { formatPKR } from '@/domain/money';
import { REGISTRATION_STATUS_LABELS } from '@/domain/registration/types';
import { useAdminQuery } from '@/hooks/useAdminQuery';
import { useAdminSession } from '@/hooks/useAdminSession';
import { useAdminSync } from '@/hooks/useAdminSync';
import { useEventContent } from '@/hooks/useEventContent';
import { useServices } from '@/hooks/useServices';
import { downloadTextFile } from '@/lib/download';
import { isReadOnly } from '@/services/contracts/auth';

/** Search runs after typing pauses this long. */
const SEARCH_DEBOUNCE_MS = 250;

const timeFormat = new Intl.DateTimeFormat('en-PK', {
  hour: 'numeric',
  minute: '2-digit',
  second: '2-digit',
  timeZone: 'Asia/Karachi',
});

/**
 * Live mode: registrations load once, then refresh on request (only new or
 * changed registrations are fetched). There is no automatic polling.
 */
function RefreshBar() {
  const sync = useAdminSync();
  if (!sync) return null;
  return (
    <div className="flex flex-wrap items-center gap-3 text-sm text-fg-muted">
      <span role="status" aria-live="polite">
        {sync.refreshing
          ? 'Refreshing…'
          : sync.refreshedAt
            ? `Last refreshed ${timeFormat.format(sync.refreshedAt)} PKT`
            : 'Not loaded yet'}
      </span>
      <Button
        size="sm"
        variant="secondary"
        disabled={sync.refreshing}
        onClick={sync.refresh}
        leadingIcon={<RefreshCw aria-hidden className="size-4" />}
      >
        Refresh
      </Button>
    </div>
  );
}

const selectClass =
  'min-h-11 w-full rounded-[var(--radius-control)] border border-line-strong bg-surface/80 px-3 text-sm text-fg';

function SummaryCards() {
  const { admin } = useServices();
  const { content } = useEventContent();
  const load = useCallback(() => admin.getDashboardSummary(), [admin]);
  const summary = useAdminQuery(load);
  const [message, setMessage] = useState('');
  // Viewers get no exports; the service refuses them as well.
  const canExport = !isReadOnly(useAdminSession());

  if (summary.status === 'loading' && !summary.data)
    return <LoadingState label="Loading summary…" className="min-h-40" />;
  if (summary.status === 'error' && !summary.data)
    return <ErrorState message={summary.error.message} />;
  const data = summary.data;
  if (!data) return null;

  const stats = [
    { label: 'Registrations', value: data.counts.total },
    {
      label: REGISTRATION_STATUS_LABELS.pending_verification,
      value: data.counts.pending_verification,
    },
    { label: REGISTRATION_STATUS_LABELS.confirmed, value: data.counts.confirmed },
    { label: REGISTRATION_STATUS_LABELS.rejected, value: data.counts.rejected },
  ];

  const exportScope = async (scope: ExportScope, label: string) => {
    const result = await admin.exportRegistrations(scope);
    if (!result.ok) {
      setMessage(result.error.message);
      return;
    }
    downloadTextFile(result.data.fileName, result.data.csv);
    setMessage(
      scope === 'dj-night'
        ? `Exported ${result.data.rowCount} DJ Night guests from verified registrations (${result.data.fileName}).`
        : `Exported ${result.data.rowCount} ${label} registrations (${result.data.fileName}).`,
    );
  };

  return (
    <section aria-labelledby="summary-heading" className="space-y-6">
      <h2 id="summary-heading" className="sr-only">
        Summary
      </h2>
      <dl className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {stats.map((stat) => (
          <Card key={stat.label} className="p-5">
            <dt className="text-sm text-fg-muted">{stat.label}</dt>
            <dd className="mt-1 font-display text-3xl font-bold text-fg">{stat.value}</dd>
          </Card>
        ))}
      </dl>

      <div className="grid gap-4 lg:grid-cols-[1fr_2fr]">
        <Card className="space-y-4 self-start p-5">
          <div>
            <h3 className="font-semibold text-fg">Seat-limited competitions</h3>
            <p className="mt-1 text-xs text-fg-subtle">
              Organizers only. The public site shows no seat numbers, only “Registration closed”
              when a competition is full or closed.
            </p>
          </div>
          {data.capped.map((availability) => (
            <div key={availability.competitionId} className="space-y-1">
              <p className="text-sm text-fg-muted">
                {content.competitions.find((c) => c.id === availability.competitionId)?.shortName ??
                  availability.competitionId}{' '}
                · {availability.pending} pending · {availability.confirmed} confirmed
              </p>
              <SeatIndicator availability={availability} />
            </div>
          ))}
          {data.isDemo && (
            <p className="text-xs text-fg-subtle">
              {data.simulatedEmails} simulated email events (none sent).
            </p>
          )}
        </Card>

        <Card className="overflow-hidden">
          <div className="flex flex-wrap items-center justify-between gap-3 p-5">
            <h3 className="font-semibold text-fg">By competition</h3>
            {canExport && (
              <div className="flex flex-wrap gap-2">
                <Button
                  size="sm"
                  variant="secondary"
                  onClick={() => void exportScope('dj-night', 'DJ Night guest')}
                  leadingIcon={<Download aria-hidden className="size-4" />}
                >
                  DJ Night guest list, verified only (CSV)
                </Button>
                <Button
                  size="sm"
                  variant="secondary"
                  onClick={() => void exportScope('all', 'total')}
                  leadingIcon={<Download aria-hidden className="size-4" />}
                >
                  Export all (CSV)
                </Button>
              </div>
            )}
          </div>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[36rem] text-sm">
              <caption className="sr-only">Registrations by competition and status</caption>
              <thead className="bg-surface-2/70 text-left text-xs text-fg-subtle">
                <tr>
                  <th scope="col" className="px-4 py-2 font-medium">
                    Competition
                  </th>
                  <th scope="col" className="px-3 py-2 text-right font-medium">
                    Pending
                  </th>
                  <th scope="col" className="px-3 py-2 text-right font-medium">
                    Confirmed
                  </th>
                  <th scope="col" className="px-3 py-2 text-right font-medium">
                    Rejected
                  </th>
                  <th scope="col" className="px-3 py-2 text-right font-medium">
                    Total
                  </th>
                  {canExport && (
                    <th scope="col" className="px-4 py-2 text-right font-medium">
                      <span className="sr-only">Export</span>
                    </th>
                  )}
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {data.breakdown.map((row) => (
                  <tr key={row.id}>
                    <th scope="row" className="px-4 py-2 text-left font-medium text-fg">
                      {row.label}
                    </th>
                    <td className="px-3 py-2 text-right tabular-nums">
                      {row.counts.pending_verification}
                    </td>
                    <td className="px-3 py-2 text-right tabular-nums">{row.counts.confirmed}</td>
                    <td className="px-3 py-2 text-right tabular-nums">{row.counts.rejected}</td>
                    <td className="px-3 py-2 text-right font-semibold tabular-nums">
                      {row.counts.total}
                    </td>
                    {canExport && (
                      <td className="px-4 py-1 text-right">
                        <Button
                          size="sm"
                          variant="ghost"
                          aria-label={`Export ${row.label} registrations as CSV`}
                          onClick={() => void exportScope(row.id, row.label)}
                          leadingIcon={<Download aria-hidden className="size-4" />}
                        >
                          CSV
                        </Button>
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      </div>
      <p role="status" className="text-sm text-fg-muted">
        {message}
      </p>
    </section>
  );
}

function RegistrationList() {
  const { admin } = useServices();
  const { content } = useEventContent();
  const [query, setQuery] = useState<RegistrationQuery>(DEFAULT_QUERY);
  const [searchText, setSearchText] = useState(DEFAULT_QUERY.search);
  const ids = {
    search: useId(),
    competition: useId(),
    status: useId(),
    dj: useId(),
    sort: useId(),
  };
  const load = useCallback(() => admin.listRegistrations(query), [admin, query]);
  const page = useAdminQuery(load);
  const update = (patch: Partial<RegistrationQuery>) =>
    setQuery((current) => ({ ...current, page: 1, ...patch }));
  // Debounced: the search applies once typing pauses, not on every keystroke.
  useEffect(() => {
    const timer = setTimeout(
      () =>
        setQuery((current) =>
          current.search === searchText ? current : { ...current, page: 1, search: searchText },
        ),
      SEARCH_DEBOUNCE_MS,
    );
    return () => clearTimeout(timer);
  }, [searchText]);
  const nameFor = (id: string | null) =>
    id ? (content.competitions.find((c) => c.id === id)?.shortName ?? id) : 'DJ Night ticket only';

  return (
    <section aria-labelledby="registrations-heading" className="space-y-5">
      <h2 id="registrations-heading" className="text-2xl font-bold text-fg">
        Registrations
      </h2>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-[2fr_1.2fr_1fr_1fr_1fr]">
        <div className="relative">
          <label htmlFor={ids.search} className="mb-1 block text-xs text-fg-subtle">
            Search ID, name, email, phone or code
          </label>
          <Search
            aria-hidden
            className="pointer-events-none absolute bottom-3.5 left-3 size-4 text-fg-subtle"
          />
          <input
            id={ids.search}
            type="search"
            value={searchText}
            onChange={(event) => setSearchText(event.target.value)}
            className={`${selectClass} pl-9`}
          />
        </div>
        <div>
          <label htmlFor={ids.competition} className="mb-1 block text-xs text-fg-subtle">
            Competition
          </label>
          <select
            id={ids.competition}
            value={query.competition}
            onChange={(event) => update({ competition: event.target.value as CompetitionFilter })}
            className={selectClass}
          >
            <option value="all">All</option>
            {content.competitions.map((competition) => (
              <option key={competition.id} value={competition.id}>
                {competition.shortName}
              </option>
            ))}
            <option value="social">DJ Night ticket only</option>
          </select>
        </div>
        <div>
          <label htmlFor={ids.status} className="mb-1 block text-xs text-fg-subtle">
            Status
          </label>
          <select
            id={ids.status}
            value={query.status}
            onChange={(event) => update({ status: event.target.value as StatusFilter })}
            className={selectClass}
          >
            <option value="all">All</option>
            {Object.entries(REGISTRATION_STATUS_LABELS).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor={ids.dj} className="mb-1 block text-xs text-fg-subtle">
            DJ Night ticket
          </label>
          <select
            id={ids.dj}
            value={query.djTicket}
            onChange={(event) => update({ djTicket: event.target.value as DjTicketFilter })}
            className={selectClass}
          >
            <option value="all">All</option>
            <option value="with">Has a ticket</option>
            <option value="without">No ticket</option>
          </select>
        </div>
        <div>
          <label htmlFor={ids.sort} className="mb-1 block text-xs text-fg-subtle">
            Sort
          </label>
          <select
            id={ids.sort}
            value={query.sort}
            onChange={(event) => update({ sort: event.target.value as RegistrationSort })}
            className={selectClass}
          >
            <option value="newest">Newest first</option>
            <option value="oldest">Oldest first</option>
            <option value="name">Name A–Z</option>
            <option value="amount">Highest fee</option>
          </select>
        </div>
      </div>

      {page.status === 'error' && <ErrorState message={page.error.message} />}
      {page.status === 'loading' && !page.data && (
        <LoadingState label="Loading registrations…" className="min-h-40" />
      )}
      {page.data && (
        <>
          <p role="status" className="text-sm text-fg-muted">
            {page.data.total} {page.data.total === 1 ? 'registration' : 'registrations'} found.
          </p>
          {page.data.items.length === 0 ? (
            <EmptyState
              title="No registrations match"
              message="Try clearing the search or filters."
            />
          ) : (
            <Card className="overflow-x-auto">
              <table className="w-full min-w-[54rem] text-sm">
                <caption className="sr-only">
                  Registrations, page {page.data.page} of {page.data.pageCount}
                </caption>
                <thead className="bg-surface-2/70 text-left text-xs text-fg-subtle">
                  <tr>
                    <th scope="col" className="px-4 py-2.5 font-medium">
                      Registration
                    </th>
                    <th scope="col" className="px-3 py-2.5 font-medium">
                      Submitted (PKT)
                    </th>
                    <th scope="col" className="px-3 py-2.5 font-medium">
                      Name
                    </th>
                    <th scope="col" className="px-3 py-2.5 font-medium">
                      Entry
                    </th>
                    <th scope="col" className="px-3 py-2.5 font-medium">
                      DJ Night
                    </th>
                    <th scope="col" className="px-3 py-2.5 text-right font-medium">
                      Fee
                    </th>
                    <th scope="col" className="px-4 py-2.5 font-medium">
                      Status
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {page.data.items.map((record) => (
                    <tr key={record.id} className="hover:bg-surface-2/50">
                      <th scope="row" className="px-4 py-3 text-left font-normal">
                        <Link
                          to={`/admin/registrations/${record.id}`}
                          className="font-mono text-cyan underline-offset-4 hover:underline"
                        >
                          {record.id}
                        </Link>
                        {record.isTest && (
                          <span className="ml-2 rounded bg-warning/15 px-1.5 py-0.5 text-xs font-semibold text-warning">
                            Test
                          </span>
                        )}
                      </th>
                      <td className="px-3 py-3 whitespace-nowrap text-fg-muted">
                        {formatPktTimestamp(record.createdAt)}
                      </td>
                      <td className="px-3 py-3 text-fg">{record.participant.fullName}</td>
                      <td className="px-3 py-3 text-fg-muted">
                        {nameFor(record.competitionId)}
                        <span className="block text-xs text-fg-subtle">
                          {AFFILIATION_LABELS[record.affiliation]}
                        </span>
                      </td>
                      <td className="px-3 py-3 text-fg-muted">
                        {DJ_TICKET_LABELS[record.socialEntitlement]}
                      </td>
                      <td className="px-3 py-3 text-right text-fg tabular-nums">
                        {formatPKR(record.quote.total)}
                        {record.quote.discount && (
                          <span className="block font-mono text-xs whitespace-nowrap text-fg-subtle">
                            {record.quote.discount.code} −
                            {formatPKR(record.quote.discount.discount)}
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        <StatusBadge status={record.status} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </Card>
          )}
          {page.data.pageCount > 1 && (
            <nav aria-label="Pagination" className="flex items-center justify-between gap-3">
              <Button
                variant="secondary"
                size="sm"
                disabled={page.data.page <= 1}
                onClick={() => setQuery((current) => ({ ...current, page: current.page - 1 }))}
                leadingIcon={<ChevronLeft aria-hidden className="size-4" />}
              >
                Previous
              </Button>
              <span className="text-sm text-fg-muted">
                Page {page.data.page} of {page.data.pageCount}
              </span>
              <Button
                variant="secondary"
                size="sm"
                disabled={page.data.page >= page.data.pageCount}
                onClick={() => setQuery((current) => ({ ...current, page: current.page + 1 }))}
                trailingIcon={<ChevronRight aria-hidden className="size-4" />}
              >
                Next
              </Button>
            </nav>
          )}
        </>
      )}
    </section>
  );
}

/** Live mode: checks the production connections without exposing any credential. */
function ConnectionCheck() {
  const { admin } = useServices();
  const [report, setReport] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const check = admin.checkHealth?.bind(admin);
  if (!check) return null;
  return (
    <Card className="space-y-3 p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-lg font-semibold text-fg">System check</h2>
        <Button
          variant="secondary"
          disabled={busy}
          onClick={() => {
            setBusy(true);
            void check().then((result) => {
              setBusy(false);
              setReport(
                result.ok
                  ? [
                      ...Object.entries(result.data.checks).map(
                        ([name, value]) => `${name}: ${value}`,
                      ),
                      `production deployment: ${result.data.production ? 'yes' : 'no'}`,
                      `accepting registrations: ${result.data.liveEnabled ? 'yes' : 'no'}`,
                    ].join('\n')
                  : result.error.message,
              );
            });
          }}
        >
          {busy ? 'Checking…' : 'Check connections'}
        </Button>
      </div>
      <div role="status" aria-live="polite">
        {report && <pre className="text-sm whitespace-pre-wrap text-fg-muted">{report}</pre>}
      </div>
    </Card>
  );
}

export function AdminDashboardPage() {
  const { admin } = useServices();
  const live = Boolean(admin.checkHealth);
  const readOnly = isReadOnly(useAdminSession());
  return (
    <div className="space-y-10">
      <PageMeta title="Admin dashboard" />
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h1 className="text-3xl font-bold">Dashboard</h1>
          <RefreshBar />
        </div>
        {readOnly ? (
          <Notice tone="info" title="Read-only access">
            You can view registrations, statuses, team details and the DJ Night guest list. Contact
            details, CNICs and payment details are masked, and payment screenshots, exports and all
            changes are reserved for the super admin.
          </Notice>
        ) : live ? (
          <ConnectionCheck />
        ) : (
          <Notice tone="demo" title="Demo data only">
            Synthetic registrations plus any you submit in this tab. Nothing is stored on a server,
            and a page reload restores the demo data.
          </Notice>
        )}
      </div>
      <SummaryCards />
      <DjNightGuestList />
      <RegistrationList />
    </div>
  );
}
