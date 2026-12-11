import { FilePlus2, FileText, ImagePlus, RefreshCw, Trash2 } from 'lucide-react';
import {
  useEffect,
  useRef,
  useState,
  type InputHTMLAttributes,
  type ReactNode,
  type TextareaHTMLAttributes,
} from 'react';
import { cn } from '@/lib/cn';
import { Button } from './Button';
import { fieldId } from './fieldId';

const controlClass =
  'w-full rounded-[var(--radius-control)] border bg-surface px-4 text-base text-ink placeholder:text-ink-muted transition-colors hover:border-ink/60 focus:border-primary focus:outline-2 focus:outline-offset-0 focus:outline-primary/30 disabled:bg-surface-muted disabled:opacity-70 aria-[invalid=true]:border-danger';

interface FieldShellProps {
  path: string;
  label: ReactNode;
  hint?: ReactNode;
  error?: string;
  optional?: boolean;
  children: (props: {
    id: string;
    'aria-invalid': boolean;
    'aria-describedby': string | undefined;
  }) => ReactNode;
  className?: string;
}

/** Label, hint and error wiring shared by every field. */
export function FieldShell({
  path,
  label,
  hint,
  error,
  optional,
  children,
  className,
}: FieldShellProps) {
  const id = fieldId(path);
  const hintId = hint ? `${id}-hint` : undefined;
  const errorId = error ? `${id}-error` : undefined;
  const describedBy = [errorId, hintId].filter(Boolean).join(' ') || undefined;
  return (
    <div className={cn('space-y-1.5', className)}>
      <label htmlFor={id} className="block text-sm font-medium text-fg">
        {label}
        {optional && <span className="ml-1.5 font-normal text-fg-subtle">(optional)</span>}
      </label>
      {children({ id, 'aria-invalid': Boolean(error), 'aria-describedby': describedBy })}
      {hint && (
        <p id={hintId} className="text-xs text-fg-subtle">
          {hint}
        </p>
      )}
      {error && (
        <p id={errorId} className="text-sm text-danger">
          {error}
        </p>
      )}
    </div>
  );
}

type TextFieldProps = Omit<InputHTMLAttributes<HTMLInputElement>, 'onChange' | 'value' | 'id'> & {
  path: string;
  label: ReactNode;
  value: string;
  onValueChange: (value: string) => void;
  hint?: ReactNode;
  error?: string;
  optional?: boolean;
};

export function TextField({
  path,
  label,
  value,
  onValueChange,
  hint,
  error,
  optional,
  className,
  ...inputProps
}: TextFieldProps) {
  return (
    <FieldShell
      path={path}
      label={label}
      hint={hint}
      error={error}
      optional={optional}
      className={className}
    >
      {(aria) => (
        <input
          {...inputProps}
          {...aria}
          name={path}
          value={value}
          onChange={(event) => onValueChange(event.target.value)}
          className={cn(
            controlClass,
            'min-h-12',
            error ? 'border-danger' : 'border-control-border',
          )}
        />
      )}
    </FieldShell>
  );
}

type TextAreaFieldProps = Omit<
  TextareaHTMLAttributes<HTMLTextAreaElement>,
  'onChange' | 'value' | 'id'
> & {
  path: string;
  label: ReactNode;
  value: string;
  onValueChange: (value: string) => void;
  hint?: ReactNode;
  error?: string;
  optional?: boolean;
};

export function TextAreaField({
  path,
  label,
  value,
  onValueChange,
  hint,
  error,
  optional,
  className,
  ...areaProps
}: TextAreaFieldProps) {
  return (
    <FieldShell
      path={path}
      label={label}
      hint={hint}
      error={error}
      optional={optional}
      className={className}
    >
      {(aria) => (
        <textarea
          {...areaProps}
          {...aria}
          name={path}
          value={value}
          onChange={(event) => onValueChange(event.target.value)}
          className={cn(
            controlClass,
            'min-h-28 py-3',
            error ? 'border-danger' : 'border-control-border',
          )}
        />
      )}
    </FieldShell>
  );
}

export interface ChoiceOption<T extends string> {
  value: T;
  label: ReactNode;
  description?: ReactNode;
  disabled?: boolean;
  /** Extra content on the right, e.g. a fee. */
  aside?: ReactNode;
}

/** Radio group rendered as selectable cards; keyboard behaviour is native. */
export function ChoiceCards<T extends string>({
  path,
  legend,
  options,
  value,
  onChange,
  error,
  hint,
  columns = 1,
}: {
  path: string;
  legend: ReactNode;
  options: ChoiceOption<T>[];
  value: T | null;
  onChange: (value: T) => void;
  error?: string;
  hint?: ReactNode;
  columns?: 1 | 2 | 3;
}) {
  const id = fieldId(path);
  const errorId = error ? `${id}-error` : undefined;
  const hintId = hint ? `${id}-hint` : undefined;
  return (
    <fieldset
      id={id}
      aria-describedby={[errorId, hintId].filter(Boolean).join(' ') || undefined}
      aria-invalid={Boolean(error)}
      tabIndex={-1}
      className="space-y-3 outline-none"
    >
      <legend className="mb-3 text-base font-semibold text-fg">{legend}</legend>
      {hint && (
        <p id={hintId} className="-mt-1 text-sm text-fg-muted">
          {hint}
        </p>
      )}
      <div
        className={cn(
          'grid gap-3',
          columns === 2 && 'sm:grid-cols-2',
          columns === 3 && 'sm:grid-cols-2 lg:grid-cols-3',
        )}
      >
        {options.map((option) => {
          const checked = value === option.value;
          return (
            <label
              key={option.value}
              className={cn(
                'relative flex cursor-pointer gap-3 rounded-[var(--radius-card)] border p-4 transition-colors has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-primary',
                checked
                  ? 'border-primary bg-primary-soft shadow-[inset_0_0_0_1px_var(--color-primary)]'
                  : 'border-control-border/60 bg-surface hover:border-ink/50',
                option.disabled && 'cursor-not-allowed opacity-60 hover:border-control-border/60',
              )}
            >
              <input
                type="radio"
                name={path}
                value={option.value}
                checked={checked}
                disabled={option.disabled}
                onChange={() => onChange(option.value)}
                className="mt-1 size-4 shrink-0 accent-primary focus-visible:outline-none"
              />
              <span className="min-w-0 flex-1">
                <span className="block font-medium text-fg">{option.label}</span>
                {option.description && (
                  <span className="mt-0.5 block text-sm text-fg-muted">{option.description}</span>
                )}
              </span>
              {option.aside && <span className="shrink-0 text-right text-sm">{option.aside}</span>}
            </label>
          );
        })}
      </div>
      {error && (
        <p id={errorId} className="text-sm text-danger">
          {error}
        </p>
      )}
    </fieldset>
  );
}

export function CheckboxField({
  path,
  label,
  description,
  checked,
  onChange,
  error,
}: {
  path: string;
  label: ReactNode;
  description?: ReactNode;
  checked: boolean;
  onChange: (checked: boolean) => void;
  error?: string;
}) {
  const id = fieldId(path);
  const errorId = error ? `${id}-error` : undefined;
  return (
    <div>
      <label
        htmlFor={id}
        className={cn(
          'flex cursor-pointer items-start gap-3 rounded-[var(--radius-card)] border p-4 transition-colors has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-primary',
          checked
            ? 'border-primary bg-primary-soft shadow-[inset_0_0_0_1px_var(--color-primary)]'
            : 'border-control-border/60 bg-surface hover:border-ink/50',
        )}
      >
        <input
          id={id}
          type="checkbox"
          name={path}
          checked={checked}
          aria-invalid={Boolean(error)}
          aria-describedby={errorId}
          onChange={(event) => onChange(event.target.checked)}
          className="mt-0.5 size-5 shrink-0 accent-primary focus-visible:outline-none"
        />
        <span>
          <span className="block font-medium text-fg">{label}</span>
          {description && <span className="mt-0.5 block text-sm text-fg-muted">{description}</span>}
        </span>
      </label>
      {error && (
        <p id={errorId} className="mt-1.5 text-sm text-danger">
          {error}
        </p>
      )}
    </div>
  );
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

/**
 * Image picker with preview, replace and remove. The preview uses an object
 * URL that is revoked when the file changes or the field unmounts; the file
 * itself never leaves the browser in Phase 1.
 */
export function ImageFileField({
  path,
  label,
  hint,
  error,
  optional,
  file,
  accept,
  onChange,
}: {
  path: string;
  label: string;
  hint?: ReactNode;
  error?: string;
  optional?: boolean;
  file: File | null;
  accept: string;
  onChange: (file: File | null) => void;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);

  useEffect(() => {
    if (!file || !file.type.startsWith('image/')) return;
    const url = URL.createObjectURL(file);
    // Publishing the URL is the point of this effect; it is revoked on cleanup.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setPreviewUrl(url);
    return () => {
      URL.revokeObjectURL(url);
      setPreviewUrl(null);
    };
  }, [file]);

  return (
    <FieldShell path={path} label={label} hint={hint} error={error} optional={optional}>
      {(aria) => (
        <div className="space-y-3">
          <input
            {...aria}
            ref={inputRef}
            type="file"
            tabIndex={-1}
            name={path}
            accept={accept}
            className="sr-only"
            onChange={(event) => {
              onChange(event.target.files?.[0] ?? null);
              // Allow re-selecting the same file after removal.
              event.target.value = '';
            }}
          />
          {file ? (
            <div className="flex flex-col gap-4 rounded-[var(--radius-card)] border border-control-border/60 bg-surface p-4 sm:flex-row sm:items-center">
              {previewUrl && (
                <img
                  src={previewUrl}
                  alt={`Preview of ${file.name}`}
                  className="h-28 w-full rounded-lg object-cover sm:w-40"
                />
              )}
              <div className="min-w-0 flex-1">
                <p className="truncate font-medium text-fg">{file.name}</p>
                <p className="text-sm text-fg-subtle">
                  {formatBytes(file.size)} · {file.type || 'unknown type'}
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => inputRef.current?.click()}
                  aria-label={`Replace ${label.toLowerCase()}`}
                  leadingIcon={<RefreshCw aria-hidden className="size-4" />}
                >
                  Replace
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => onChange(null)}
                  aria-label={`Remove ${label.toLowerCase()}`}
                  leadingIcon={<Trash2 aria-hidden className="size-4" />}
                >
                  Remove
                </Button>
              </div>
            </div>
          ) : (
            <Button
              variant="secondary"
              onClick={() => inputRef.current?.click()}
              aria-label={`Choose ${label.toLowerCase()}`}
              aria-describedby={aria['aria-describedby']}
              data-file-trigger
              leadingIcon={<ImagePlus aria-hidden className="size-5" />}
              className={cn('w-full border-dashed bg-surface', error && 'border-danger')}
            >
              Choose image
            </Button>
          )}
        </div>
      )}
    </FieldShell>
  );
}

function FileRow({
  file,
  label,
  onReplace,
  onRemove,
}: {
  file: File;
  label: string;
  onReplace?: () => void;
  onRemove: () => void;
}) {
  return (
    <div className="flex flex-col gap-3 rounded-[var(--radius-card)] border border-control-border/60 bg-surface p-4 sm:flex-row sm:items-center">
      <FileText aria-hidden className="size-6 shrink-0 text-primary" />
      <div className="min-w-0 flex-1">
        <p className="truncate font-medium text-fg">{file.name}</p>
        <p className="text-sm text-fg-subtle">
          {formatBytes(file.size)} · {file.type || 'unknown type'}
        </p>
      </div>
      <div className="flex flex-wrap gap-2">
        {onReplace && (
          <Button
            variant="secondary"
            size="sm"
            onClick={onReplace}
            aria-label={`Replace ${label}`}
            leadingIcon={<RefreshCw aria-hidden className="size-4" />}
          >
            Replace
          </Button>
        )}
        <Button
          variant="ghost"
          size="sm"
          onClick={onRemove}
          aria-label={`Remove ${label}`}
          leadingIcon={<Trash2 aria-hidden className="size-4" />}
        >
          Remove
        </Button>
      </div>
    </div>
  );
}

/**
 * Picker for one or more documents or images, listed by name and size. With
 * `maxFiles` above 1 each pick adds a file until the limit. Files never leave
 * the browser in Phase 1.
 */
export function FileField({
  path,
  label,
  hint,
  error,
  optional,
  files,
  accept,
  maxFiles = 1,
  onChange,
}: {
  path: string;
  label: string;
  hint?: ReactNode;
  error?: string;
  optional?: boolean;
  files: File[];
  accept: string;
  maxFiles?: number;
  onChange: (files: File[]) => void;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const single = maxFiles === 1;
  const lower = label.toLowerCase();
  const canAdd = files.length < maxFiles;

  return (
    <FieldShell path={path} label={label} hint={hint} error={error} optional={optional}>
      {(aria) => (
        <div className="space-y-3">
          <input
            {...aria}
            ref={inputRef}
            type="file"
            tabIndex={-1}
            name={path}
            accept={accept}
            multiple={!single}
            className="sr-only"
            onChange={(event) => {
              const picked = Array.from(event.target.files ?? []);
              if (picked.length) {
                onChange(single ? picked.slice(0, 1) : [...files, ...picked].slice(0, maxFiles));
              }
              event.target.value = '';
            }}
          />
          {files.map((file, index) => (
            <FileRow
              key={`${file.name}-${index}`}
              file={file}
              label={single ? lower : `${file.name}`}
              onReplace={single ? () => inputRef.current?.click() : undefined}
              onRemove={() => onChange(files.filter((_, i) => i !== index))}
            />
          ))}
          {canAdd && (
            <Button
              variant="secondary"
              onClick={() => inputRef.current?.click()}
              aria-describedby={aria['aria-describedby']}
              data-file-trigger
              leadingIcon={<FilePlus2 aria-hidden className="size-5" />}
              className={cn('w-full border-dashed bg-surface', error && 'border-danger')}
            >
              {files.length ? `Add another ${lower.replace(/s$/, '')}` : `Choose ${lower}`}
            </Button>
          )}
        </div>
      )}
    </FieldShell>
  );
}
