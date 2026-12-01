import type { Speaker } from '@/domain/types';

function initials(name: string): string {
  return name
    .split(/\s+/)
    .map((part) => part[0])
    .filter(Boolean)
    .slice(0, 2)
    .join('')
    .toUpperCase();
}

/** Reusable speaker profile; only confirmed speakers with approved photos are shown. */
export function SpeakerCard({ speaker }: { speaker: Speaker }) {
  return (
    <figure className="flex items-center gap-4 rounded-xl border border-line bg-surface-2/70 p-4">
      {speaker.photo ? (
        <img
          src={speaker.photo}
          alt={speaker.name}
          loading="lazy"
          width={64}
          height={64}
          className="size-16 shrink-0 rounded-full object-cover"
        />
      ) : (
        <span
          aria-hidden
          className="inline-flex size-16 shrink-0 items-center justify-center rounded-full border border-line-strong bg-surface-3 font-display text-lg font-bold text-fg-muted"
        >
          {initials(speaker.name)}
        </span>
      )}
      <figcaption className="min-w-0">
        <p className="font-semibold text-fg">{speaker.name}</p>
        <p className="text-sm text-fg-muted">{speaker.title}</p>
        <p className="text-sm text-fg-subtle">{speaker.organization}</p>
      </figcaption>
    </figure>
  );
}
