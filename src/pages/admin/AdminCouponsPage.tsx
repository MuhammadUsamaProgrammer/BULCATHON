import { Archive, Pencil, Plus, Power, PowerOff, Save, Search } from 'lucide-react';
import { useCallback, useEffect, useId, useRef, useState, type ReactNode } from 'react';
import { PageMeta } from '@/components/layout/PageMeta';
import { Badge, type BadgeTone } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Dialog } from '@/components/ui/Dialog';
import { EmptyState, ErrorState, LoadingState } from '@/components/ui/feedback';
import { CheckboxField, TextAreaField, TextField } from '@/components/ui/form';
import { fieldId } from '@/components/ui/fieldId';
import { Notice } from '@/components/ui/Notice';
import { formatPktTimestamp } from '@/domain/admin/export';
import { isoToKarachiLocal, karachiLocalToIso } from '@/domain/admin/settings';
import { AFFILIATION_LABELS } from '@/domain/feeDisplay';
import { formatPKR } from '@/domain/money';
import {
  COUPON_STATUS_LABELS,
  type CouponAction,
  type CouponComponents,
  type CouponFormat,
  type CouponInput,
  type CouponStatus,
  type CouponStatusFilter,
  type CouponSummary,
  type CouponType,
  describeCoupon,
  describeCouponValue,
  emptyCouponInput,
  filterCoupons,
  normalizeCouponCode,
} from '@/domain/registration/coupons';
import type { Affiliation } from '@/domain/types';
import { useAdminQuery } from '@/hooks/useAdminQuery';
import { useEventContent } from '@/hooks/useEventContent';
import { useServices } from '@/hooks/useServices';

const selectClass =
  'min-h-11 w-full rounded-[var(--radius-control)] border border-line-strong bg-surface/80 px-3 text-sm text-fg';

const STATUS_TONES: Record<CouponStatus, BadgeTone> = {
  active: 'success',
  scheduled: 'blue',
  expired: 'neutral',
  exhausted: 'warning',
  disabled: 'neutral',
  archived: 'neutral',
};

const ACTION_LABELS: Record<CouponAction, string> = {
  created: 'Created',
  edited: 'Edited',
  enabled: 'Enabled',
  disabled: 'Disabled',
  archived: 'Archived',
};

const COMPONENT_OPTIONS: { value: CouponComponents; label: string }[] = [
  { value: 'both', label: 'Competition fee and DJ Night ticket' },
  { value: 'competition', label: 'Competition fee only' },
  { value: 'dj', label: 'DJ Night ticket only' },
];

const TIERS: Affiliation[] = ['bulc', 'outsider'];

function useFormatName() {
  const { content } = useEventContent();
  return useCallback(
    (format: CouponFormat) =>
      format === 'dj-only'
        ? 'DJ Night tickets'
        : (content.competitions.find((competition) => competition.id === format)?.shortName ??
          format),
    [content],
  );
}

function validity(summary: CouponSummary): string {
  const { startsAt, endsAt } = summary.coupon;
  if (!startsAt && !endsAt) return 'No time limit';
  if (startsAt && endsAt) return `${formatPktTimestamp(startsAt)} to ${formatPktTimestamp(endsAt)}`;
  if (startsAt) return `From ${formatPktTimestamp(startsAt)}`;
  return endsAt ? `Until ${formatPktTimestamp(endsAt)}` : 'No time limit';
}

/** Form state keeps raw text so partial input is never lost. */
interface CouponFormState {
  code: string;
  type: CouponType;
  value: string;
  components: CouponComponents;
  allFormats: boolean;
  formats: CouponFormat[];
  tiers: Affiliation[];
  startsAt: string;
  endsAt: string;
  limit: string;
  enabled: boolean;
  note: string;
}

function toFormState(input: CouponInput): CouponFormState {
  return {
    code: input.code,
    type: input.type,
    value: input.value ? String(input.value) : '',
    components: input.components,
    allFormats: input.formats === 'all',
    formats: input.formats === 'all' ? [] : input.formats,
    tiers: input.tiers,
    startsAt: isoToKarachiLocal(input.startsAt),
    endsAt: isoToKarachiLocal(input.endsAt),
    limit: input.maxRedemptions === null ? '' : String(input.maxRedemptions),
    enabled: input.enabled,
    note: input.note,
  };
}

const WHOLE = /^\d+$/;

/** Parses the form; field errors for anything that is not a number or a time. */
function fromFormState(form: CouponFormState): {
  input: CouponInput;
  errors: Record<string, string>;
} {
  const errors: Record<string, string> = {};
  if (!normalizeCouponCode(form.code)) {
    errors.code = 'Enter a code of 3–24 letters, numbers or hyphens.';
  }
  const value = form.value.trim();
  if (!WHOLE.test(value)) errors.value = 'Enter a whole number above 0.';
  const limit = form.limit.trim();
  if (limit && !WHOLE.test(limit)) {
    errors.maxRedemptions = 'Enter a whole number of 1 or more, or leave it empty.';
  }
  const startsAt = form.startsAt ? karachiLocalToIso(form.startsAt) : null;
  if (form.startsAt && !startsAt) errors.startsAt = 'Enter a valid start time.';
  const endsAt = form.endsAt ? karachiLocalToIso(form.endsAt) : null;
  if (form.endsAt && !endsAt) errors.endsAt = 'Enter a valid end time.';
  return {
    input: {
      code: form.code,
      type: form.type,
      value: WHOLE.test(value) ? Number(value) : 0,
      components: form.components,
      formats: form.allFormats ? 'all' : form.formats,
      tiers: form.tiers,
      startsAt,
      endsAt,
      maxRedemptions: limit && WHOLE.test(limit) ? Number(limit) : null,
      enabled: form.enabled,
      note: form.note,
    },
    errors,
  };
}

function Fieldset({
  legend,
  error,
  path,
  children,
}: {
  legend: string;
  error?: string;
  path: string;
  children: ReactNode;
}) {
  const id = fieldId(path);
  return (
    <fieldset
      id={id}
      tabIndex={-1}
      aria-describedby={error ? `${id}-error` : undefined}
      className="space-y-2 outline-none"
    >
      <legend className="mb-2 text-sm font-medium text-fg">{legend}</legend>
      {children}
      {error && (
        <p id={`${id}-error`} className="text-sm text-danger">
          {error}
        </p>
      )}
    </fieldset>
  );
}

function Check({
  label,
  checked,
  onChange,
  type = 'checkbox',
  name,
}: {
  label: string;
  checked: boolean;
  onChange: () => void;
  type?: 'checkbox' | 'radio';
  name?: string;
}) {
  return (
    <label className="flex min-h-11 cursor-pointer items-center gap-3 rounded-[var(--radius-control)] border border-line px-3 text-sm text-fg has-[:checked]:border-primary has-[:checked]:bg-primary-soft has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-primary">
      <input
        type={type}
        name={name}
        checked={checked}
        onChange={onChange}
        className="size-4 shrink-0 accent-primary focus-visible:outline-none"
      />
      {label}
    </label>
  );
}

const FIELD_ORDER = [
  'code',
  'value',
  'formats',
  'tiers',
  'startsAt',
  'endsAt',
  'maxRedemptions',
  'note',
];

function CouponForm({
  existing,
  onDone,
}: {
  existing: CouponSummary | null;
  onDone: (message: string | null) => void;
}) {
  const { admin } = useServices();
  const { content } = useEventContent();
  const formatName = useFormatName();
  const headingRef = useRef<HTMLHeadingElement>(null);
  const [form, setForm] = useState<CouponFormState>(() =>
    toFormState(existing ? existing.coupon : emptyCouponInput()),
  );
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const ids = { components: useId(), type: useId() };

  useEffect(() => headingRef.current?.focus(), []);

  const edit = (patch: Partial<CouponFormState>) =>
    setForm((current) => ({ ...current, ...patch }));
  const toggle = <T,>(list: T[], item: T) =>
    list.includes(item) ? list.filter((entry) => entry !== item) : [...list, item];

  const parsed = fromFormState(form);
  const preview =
    parsed.input.value > 0 && Object.keys(parsed.errors).length === 0
      ? describeCoupon(parsed.input, formatName)
      : null;

  const focusFirstError = (fieldErrors: Record<string, string>) => {
    const first = FIELD_ORDER.find((key) => fieldErrors[key]);
    if (first) document.getElementById(fieldId(`coupon.${first}`))?.focus();
  };

  const save = async () => {
    setFormError(null);
    if (Object.keys(parsed.errors).length > 0) {
      setErrors(parsed.errors);
      setFormError('Some coupon details need attention.');
      focusFirstError(parsed.errors);
      return;
    }
    setBusy(true);
    const result = await admin.saveCoupon(parsed.input, existing?.coupon.code ?? null);
    setBusy(false);
    if (!result.ok) {
      const fieldErrors = result.error.fieldErrors ?? {};
      setErrors(fieldErrors);
      setFormError(result.error.message);
      focusFirstError(fieldErrors);
      return;
    }
    onDone(
      existing
        ? `Saved ${result.data.coupon.code}. Registrations that already used it keep their discount.`
        : `Created ${result.data.coupon.code}.`,
    );
  };

  const formats: CouponFormat[] = [
    ...content.competitions.map((competition) => competition.id),
    'dj-only',
  ];

  return (
    <Card className="space-y-6 p-6">
      <div className="space-y-1">
        <h2 ref={headingRef} tabIndex={-1} className="text-xl font-semibold text-fg outline-none">
          {existing ? `Edit ${existing.coupon.code}` : 'New discount code'}
        </h2>
        <p className="text-sm text-fg-muted">
          One code per registration. Saved registrations keep the discount they were given.
        </p>
      </div>
      <form
        noValidate
        className="space-y-6"
        onSubmit={(event) => {
          event.preventDefault();
          void save();
        }}
      >
        <div className="grid gap-5 md:grid-cols-2">
          <TextField
            path="coupon.code"
            label="Code"
            value={form.code}
            onValueChange={(code) => edit({ code: code.toUpperCase() })}
            error={errors.code}
            hint={
              existing
                ? 'The code cannot change after creation.'
                : '3–24 letters, numbers or hyphens. Saved in capitals.'
            }
            disabled={Boolean(existing)}
            autoComplete="off"
            spellCheck={false}
          />
          <div className="space-y-1.5">
            <label htmlFor={ids.components} className="block text-sm font-medium text-fg">
              Discounts
            </label>
            <select
              id={ids.components}
              value={form.components}
              onChange={(event) => edit({ components: event.target.value as CouponComponents })}
              className={selectClass}
            >
              {COMPONENT_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
            <p className="text-xs text-fg-subtle">
              DJ Night tickets included in a fee cost nothing and cannot be discounted.
            </p>
          </div>
        </div>

        <div className="grid gap-5 md:grid-cols-2">
          <Fieldset legend="Type" path="coupon.type">
            <div className="grid gap-2 sm:grid-cols-2">
              <Check
                type="radio"
                name={ids.type}
                label="Fixed amount (Rs)"
                checked={form.type === 'fixed'}
                onChange={() => edit({ type: 'fixed' })}
              />
              <Check
                type="radio"
                name={ids.type}
                label="Percentage"
                checked={form.type === 'percentage'}
                onChange={() => edit({ type: 'percentage' })}
              />
            </div>
          </Fieldset>
          <TextField
            path="coupon.value"
            label={form.type === 'fixed' ? 'Amount off (Rs)' : 'Percentage off'}
            value={form.value}
            onValueChange={(value) => edit({ value })}
            error={errors.value}
            inputMode="numeric"
            hint={
              form.type === 'fixed'
                ? 'Whole rupees. Never more than the fee it applies to.'
                : 'Whole number, 1–100. Rounded once, to whole rupees.'
            }
          />
        </div>

        <Fieldset legend="Formats" path="coupon.formats" error={errors.formats}>
          <div className="grid gap-2 sm:grid-cols-2">
            <Check
              type="radio"
              name="coupon-formats"
              label="Every competition and DJ Night ticket"
              checked={form.allFormats}
              onChange={() => edit({ allFormats: true })}
            />
            <Check
              type="radio"
              name="coupon-formats"
              label="Selected formats only"
              checked={!form.allFormats}
              onChange={() => edit({ allFormats: false })}
            />
          </div>
          {!form.allFormats && (
            <div className="grid gap-2 pt-2 sm:grid-cols-2 lg:grid-cols-3">
              {formats.map((format) => (
                <Check
                  key={format}
                  label={format === 'dj-only' ? 'DJ Night ticket only' : formatName(format)}
                  checked={form.formats.includes(format)}
                  onChange={() => edit({ formats: toggle(form.formats, format) })}
                />
              ))}
            </div>
          )}
        </Fieldset>

        <Fieldset legend="Participant types" path="coupon.tiers" error={errors.tiers}>
          <div className="grid gap-2 sm:grid-cols-2">
            {TIERS.map((tier) => (
              <Check
                key={tier}
                label={AFFILIATION_LABELS[tier]}
                checked={form.tiers.includes(tier)}
                onChange={() => edit({ tiers: toggle(form.tiers, tier) })}
              />
            ))}
          </div>
        </Fieldset>

        <div className="grid gap-5 md:grid-cols-3">
          <TextField
            path="coupon.startsAt"
            label="Starts (PKT)"
            type="datetime-local"
            optional
            value={form.startsAt}
            onValueChange={(startsAt) => edit({ startsAt })}
            error={errors.startsAt}
          />
          <TextField
            path="coupon.endsAt"
            label="Ends (PKT)"
            type="datetime-local"
            optional
            value={form.endsAt}
            onValueChange={(endsAt) => edit({ endsAt })}
            error={errors.endsAt}
          />
          <TextField
            path="coupon.maxRedemptions"
            label="Usage limit"
            optional
            inputMode="numeric"
            value={form.limit}
            onValueChange={(limit) => edit({ limit })}
            error={errors.maxRedemptions}
            hint="Pending and confirmed registrations count; rejected ones free their use."
          />
        </div>

        <TextAreaField
          path="coupon.note"
          label="Internal note"
          optional
          value={form.note}
          onValueChange={(note) => edit({ note })}
          error={errors.note}
          hint="Only organizers see this, e.g. who the code was given to."
        />

        <CheckboxField
          path="coupon.enabled"
          label="Enabled"
          description="Participants can apply the code while it is enabled and within its dates."
          checked={form.enabled}
          onChange={(enabled) => edit({ enabled })}
        />

        <div aria-live="polite">
          {preview && (
            <Notice tone="info" title="What this code does">
              {preview}
            </Notice>
          )}
        </div>
        {formError && (
          <Notice tone="danger" role="alert">
            {formError}
          </Notice>
        )}

        <div className="flex flex-wrap gap-3">
          <Button
            type="submit"
            disabled={busy}
            leadingIcon={<Save aria-hidden className="size-4" />}
          >
            {existing ? 'Save changes' : 'Create code'}
          </Button>
          <Button variant="ghost" onClick={() => onDone(null)}>
            Cancel
          </Button>
        </div>
      </form>

      {existing && existing.coupon.history.length > 0 && (
        <div className="border-t border-line pt-5">
          <h3 className="text-sm font-semibold text-fg">History</h3>
          <ol className="mt-2 space-y-1 text-sm text-fg-muted">
            {existing.coupon.history.map((change, index) => (
              <li key={`${change.at}-${index}`}>
                {ACTION_LABELS[change.action]} by {change.actor} · {formatPktTimestamp(change.at)}{' '}
                PKT
              </li>
            ))}
          </ol>
        </div>
      )}
    </Card>
  );
}

interface Confirm {
  action: 'disable' | 'archive';
  summary: CouponSummary;
}

/** Discount codes stay disabled on the live site until server-side codes exist. */
export function AdminCouponsPage() {
  const { demo } = useServices();
  if (!demo) {
    return (
      <div className="space-y-3">
        <PageMeta title="Discount codes" />
        <h1 className="text-3xl font-bold">Discount codes</h1>
        <Notice tone="info">Discount codes are not available yet.</Notice>
      </div>
    );
  }
  return <CouponsManager />;
}

function CouponsManager() {
  const { admin, demo } = useServices();
  const formatName = useFormatName();
  const load = useCallback(() => admin.listCoupons(), [admin]);
  const list = useAdminQuery(load);
  const ids = { search: useId(), status: useId() };
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState<CouponStatusFilter>('current');
  const [editing, setEditing] = useState<{ summary: CouponSummary | null } | null>(null);
  const [confirm, setConfirm] = useState<Confirm | null>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ tone: 'success' | 'danger'; text: string } | null>(null);

  if (list.status === 'loading' && !list.data) {
    return <LoadingState label="Loading discount codes…" />;
  }
  if (list.status === 'error' && !list.data) return <ErrorState message={list.error.message} />;
  const all = list.data ?? [];
  const shown = filterCoupons(all, { search, status });

  const finishEditing = (text: string | null) => {
    setEditing(null);
    if (text) setMessage({ tone: 'success', text });
  };

  const setEnabled = async (summary: CouponSummary, enabled: boolean) => {
    setBusy(true);
    const result = await admin.setCouponEnabled(summary.coupon.code, enabled);
    setBusy(false);
    setConfirm(null);
    setMessage(
      result.ok
        ? {
            tone: 'success',
            text: `${summary.coupon.code} is ${enabled ? 'enabled' : 'disabled'}.`,
          }
        : { tone: 'danger', text: result.error.message },
    );
  };

  const archive = async (summary: CouponSummary) => {
    setBusy(true);
    const result = await admin.archiveCoupon(summary.coupon.code);
    setBusy(false);
    setConfirm(null);
    setMessage(
      result.ok
        ? { tone: 'success', text: `${summary.coupon.code} is archived.` }
        : { tone: 'danger', text: result.error.message },
    );
  };

  const target = confirm?.summary.coupon.code ?? '';

  return (
    <div className="space-y-8">
      <PageMeta title="Discount codes" />
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-1">
          <h1 className="text-3xl font-bold">Discount codes</h1>
          <p className="text-fg-muted">
            Codes participants can apply at the fee summary. None exist until an organizer creates
            one.
          </p>
        </div>
        {!editing && (
          <Button
            onClick={() => {
              setMessage(null);
              setEditing({ summary: null });
            }}
            leadingIcon={<Plus aria-hidden className="size-4" />}
          >
            New code
          </Button>
        )}
      </div>

      <Notice tone="demo" title="Demo codes only">
        Codes live in this tab’s demo state and reset when the page reloads. Coupon rules (stacking,
        100% codes, which fees can be discounted) are proposals until the organizers confirm them.
      </Notice>

      <div role="status" aria-live="polite">
        {message && <Notice tone={message.tone}>{message.text}</Notice>}
      </div>

      {editing && (
        <CouponForm
          key={editing.summary?.coupon.code ?? 'new'}
          existing={editing.summary}
          onDone={finishEditing}
        />
      )}

      <section aria-labelledby="coupon-list-heading" className="space-y-4">
        <h2 id="coupon-list-heading" className="sr-only">
          All discount codes
        </h2>
        <div className="grid gap-3 sm:grid-cols-[2fr_1fr]">
          <div className="relative">
            <label htmlFor={ids.search} className="mb-1 block text-xs text-fg-subtle">
              Search code or note
            </label>
            <Search
              aria-hidden
              className="pointer-events-none absolute bottom-3.5 left-3 size-4 text-fg-subtle"
            />
            <input
              id={ids.search}
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              className={`${selectClass} pl-9`}
            />
          </div>
          <div>
            <label htmlFor={ids.status} className="mb-1 block text-xs text-fg-subtle">
              Status
            </label>
            <select
              id={ids.status}
              value={status}
              onChange={(event) => setStatus(event.target.value as CouponStatusFilter)}
              className={selectClass}
            >
              <option value="current">All except archived</option>
              <option value="all">All, including archived</option>
              {Object.entries(COUPON_STATUS_LABELS).map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </select>
          </div>
        </div>

        <p role="status" className="text-sm text-fg-muted">
          {shown.length} {shown.length === 1 ? 'code' : 'codes'} shown.
        </p>

        {all.length === 0 ? (
          <EmptyState
            title="No discount codes yet"
            message="No code is active by default. Create one when the organizers approve it."
            action={
              demo && (
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => demo.applyScenario('demo-coupons')}
                >
                  Add synthetic DEMO- codes
                </Button>
              )
            }
          />
        ) : shown.length === 0 ? (
          <EmptyState title="No codes match" message="Try clearing the search or status filter." />
        ) : (
          <Card className="overflow-x-auto">
            <table className="w-full min-w-[56rem] text-sm">
              <caption className="sr-only">Discount codes</caption>
              <thead className="bg-surface-2/70 text-left text-xs text-fg-subtle">
                <tr>
                  <th scope="col" className="px-4 py-2.5 font-medium">
                    Code
                  </th>
                  <th scope="col" className="px-3 py-2.5 font-medium">
                    Discount
                  </th>
                  <th scope="col" className="px-3 py-2.5 font-medium">
                    Valid (PKT)
                  </th>
                  <th scope="col" className="px-3 py-2.5 text-right font-medium">
                    Uses
                  </th>
                  <th scope="col" className="px-3 py-2.5 font-medium">
                    Status
                  </th>
                  <th scope="col" className="px-4 py-2.5 text-right font-medium">
                    <span className="sr-only">Actions</span>
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {shown.map((summary) => {
                  const { coupon } = summary;
                  return (
                    <tr key={coupon.code} className="align-top">
                      <th scope="row" className="px-4 py-3 text-left font-normal">
                        <span className="font-mono font-semibold whitespace-nowrap text-fg">
                          {coupon.code}
                        </span>
                        {coupon.note && (
                          <span className="mt-0.5 block max-w-56 text-xs text-fg-subtle">
                            {coupon.note}
                          </span>
                        )}
                      </th>
                      <td className="max-w-80 px-3 py-3 text-fg-muted">
                        <span className="font-semibold text-fg">{describeCouponValue(coupon)}</span>
                        <span className="mt-0.5 block text-xs">
                          {describeCoupon(coupon, formatName)}
                        </span>
                      </td>
                      <td className="px-3 py-3 text-fg-muted">{validity(summary)}</td>
                      <td className="px-3 py-3 text-right text-fg tabular-nums">
                        {summary.uses}
                        {coupon.maxRedemptions !== null && ` of ${coupon.maxRedemptions}`}
                        <span className="block text-xs whitespace-nowrap text-fg-subtle">
                          {summary.confirmedUses} confirmed · {formatPKR(summary.discountGiven)}
                        </span>
                      </td>
                      <td className="px-3 py-3">
                        <Badge tone={STATUS_TONES[summary.status]}>
                          {COUPON_STATUS_LABELS[summary.status]}
                        </Badge>
                      </td>
                      <td className="px-4 py-2 text-right">
                        {!coupon.archived && (
                          <div className="flex justify-end gap-1">
                            <Button
                              size="sm"
                              variant="ghost"
                              aria-label={`Edit ${coupon.code}`}
                              onClick={() => {
                                setMessage(null);
                                setEditing({ summary });
                              }}
                              leadingIcon={<Pencil aria-hidden className="size-4" />}
                            >
                              Edit
                            </Button>
                            {coupon.enabled ? (
                              <Button
                                size="sm"
                                variant="ghost"
                                aria-label={`Disable ${coupon.code}`}
                                onClick={() => setConfirm({ action: 'disable', summary })}
                                leadingIcon={<PowerOff aria-hidden className="size-4" />}
                              >
                                Disable
                              </Button>
                            ) : (
                              <Button
                                size="sm"
                                variant="ghost"
                                aria-label={`Enable ${coupon.code}`}
                                disabled={busy}
                                onClick={() => void setEnabled(summary, true)}
                                leadingIcon={<Power aria-hidden className="size-4" />}
                              >
                                Enable
                              </Button>
                            )}
                            <Button
                              size="sm"
                              variant="ghost"
                              aria-label={`Archive ${coupon.code}`}
                              onClick={() => setConfirm({ action: 'archive', summary })}
                              leadingIcon={<Archive aria-hidden className="size-4" />}
                            >
                              Archive
                            </Button>
                          </div>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </Card>
        )}
      </section>

      <Dialog
        open={confirm?.action === 'disable'}
        title={`Disable ${target}?`}
        description="New registrations can no longer use it, and anyone who applied it but has not paid will see it removed before payment. Registrations that already used it keep their discount. You can enable it again later."
        onClose={() => setConfirm(null)}
        footer={
          <>
            <Button variant="ghost" onClick={() => setConfirm(null)}>
              Cancel
            </Button>
            <Button
              variant="danger"
              disabled={busy}
              onClick={() => confirm && void setEnabled(confirm.summary, false)}
              leadingIcon={<PowerOff aria-hidden className="size-4" />}
            >
              Disable code
            </Button>
          </>
        }
      />
      <Dialog
        open={confirm?.action === 'archive'}
        title={`Archive ${target}?`}
        description={`It stops working for good and moves out of the main list. Its ${confirm?.summary.uses ?? 0} recorded ${confirm?.summary.uses === 1 ? 'use stays' : 'uses stay'} on the registrations. Archived codes cannot be edited or enabled again.`}
        onClose={() => setConfirm(null)}
        footer={
          <>
            <Button variant="ghost" onClick={() => setConfirm(null)}>
              Cancel
            </Button>
            <Button
              variant="danger"
              disabled={busy}
              onClick={() => confirm && void archive(confirm.summary)}
              leadingIcon={<Archive aria-hidden className="size-4" />}
            >
              Archive code
            </Button>
          </>
        }
      />
    </div>
  );
}
