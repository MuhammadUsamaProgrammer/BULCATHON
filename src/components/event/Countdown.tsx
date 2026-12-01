import { useEffect, useState } from 'react';

const UNITS = [
  { key: 'days', label: 'Days', ms: 86_400_000 },
  { key: 'hours', label: 'Hours', ms: 3_600_000 },
  { key: 'minutes', label: 'Minutes', ms: 60_000 },
  { key: 'seconds', label: 'Seconds', ms: 1_000 },
] as const;

function split(remainingMs: number) {
  let rest = Math.max(0, remainingMs);
  return UNITS.map((unit) => {
    const value = Math.floor(rest / unit.ms);
    rest -= value * unit.ms;
    return { ...unit, value };
  });
}

/**
 * Countdown to a confirmed start time. Only rendered when the event date and
 * start time are confirmed (see `getCountdownTarget`).
 */
export function Countdown({ target, label }: { target: Date; label: string }) {
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, []);

  const remaining = target.getTime() - now;
  if (remaining <= 0) {
    return <p className="font-display text-lg font-semibold text-cyan">Starting now</p>;
  }

  const parts = split(remaining);
  return (
    <div role="timer" aria-label={`Countdown to ${label}`}>
      <p className="sr-only">
        {parts.map((part) => `${part.value} ${part.label.toLowerCase()}`).join(', ')} remaining
      </p>
      <ol aria-hidden className="flex gap-2 sm:gap-3">
        {parts.map((part) => (
          <li
            key={part.key}
            className="flex w-16 flex-col items-center rounded-xl border border-line-strong bg-surface/70 py-2 backdrop-blur sm:w-20"
          >
            <span className="font-display text-2xl font-bold text-fg tabular-nums sm:text-3xl">
              {String(part.value).padStart(2, '0')}
            </span>
            <span className="text-[0.65rem] tracking-wider text-fg-subtle uppercase">
              {part.label}
            </span>
          </li>
        ))}
      </ol>
    </div>
  );
}
