import { AlertTriangle, CircleCheck, FlaskConical, Info, OctagonAlert } from 'lucide-react';
import type { ReactNode } from 'react';
import { cn } from '@/lib/cn';

export type NoticeTone = 'info' | 'warning' | 'success' | 'danger' | 'demo';

const tones: Record<NoticeTone, { className: string; icon: ReactNode; label: string }> = {
  info: {
    className: 'border-info/35 bg-info/8',
    icon: <Info aria-hidden className="size-5 text-info" />,
    label: 'Information',
  },
  demo: {
    className: 'border-violet/45 bg-violet/10',
    icon: <FlaskConical aria-hidden className="size-5 text-[#c9a3ff]" />,
    label: 'Demo notice',
  },
  warning: {
    className: 'border-warning/40 bg-warning/8',
    icon: <AlertTriangle aria-hidden className="size-5 text-warning" />,
    label: 'Warning',
  },
  success: {
    className: 'border-success/40 bg-success/8',
    icon: <CircleCheck aria-hidden className="size-5 text-success" />,
    label: 'Success',
  },
  danger: {
    className: 'border-danger/45 bg-danger/8',
    icon: <OctagonAlert aria-hidden className="size-5 text-danger" />,
    label: 'Error',
  },
};

export interface NoticeProps {
  tone?: NoticeTone;
  title?: ReactNode;
  children?: ReactNode;
  className?: string;
  /** Use `status`/`alert` only for messages that appear dynamically. */
  role?: 'status' | 'alert';
}

export function Notice({ tone = 'info', title, children, className, role }: NoticeProps) {
  const config = tones[tone];
  return (
    <div
      role={role}
      className={cn(
        'flex gap-3 rounded-[var(--radius-control)] border p-4 text-sm',
        config.className,
        className,
      )}
    >
      <span className="mt-0.5 shrink-0">{config.icon}</span>
      <div className="min-w-0 space-y-1">
        <span className="sr-only">{config.label}: </span>
        {title && <p className="font-semibold text-fg">{title}</p>}
        {children && <div className="text-fg-muted">{children}</div>}
      </div>
    </div>
  );
}
