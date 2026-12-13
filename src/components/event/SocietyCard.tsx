import { ArrowUpRight, ExternalLink } from 'lucide-react';
import { Link } from 'react-router';
import type { Competition, Session, Society, SocialPlatform } from '@/domain/types';
import { cn } from '@/lib/cn';
import { SocietyLogo } from './SocietyLogo';

const PLATFORM_LABELS: Record<SocialPlatform, string> = {
  instagram: 'Instagram',
  linkedin: 'LinkedIn',
  facebook: 'Facebook',
  website: 'Website',
  x: 'X',
  youtube: 'YouTube',
};

/** Instagram glyph (lucide 1.x ships no brand icons), drawn in the lucide style. */
function InstagramIcon({ className }: { className?: string }) {
  return (
    <svg
      aria-hidden
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
    >
      <rect width="20" height="20" x="2" y="2" rx="5" ry="5" />
      <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
      <line x1="17.5" x2="17.51" y1="6.5" y2="6.5" />
    </svg>
  );
}

/**
 * A society's verified social links (F09). Until a society supplies them the
 * card says so plainly: no guessed handles, no `#` placeholders. The visible
 * text is the platform; the accessible name also names the society.
 */
export function SocialLinks({ society }: { society: Society }) {
  if (society.links.length === 0) {
    return <p className="text-sm text-ink-muted">Social links coming soon</p>;
  }
  return (
    <ul className="flex flex-wrap gap-x-5 gap-y-1">
      {society.links.map((link) => (
        <li key={link.url}>
          <a
            href={link.url}
            target="_blank"
            rel="noreferrer noopener"
            aria-label={`${link.label || `${society.shortName} on ${PLATFORM_LABELS[link.platform]}`} (opens in a new tab)`}
            className="inline-flex min-h-11 items-center gap-1.5 text-sm font-semibold text-link hover:text-ink"
          >
            {link.platform === 'instagram' && <InstagramIcon className="size-4" />}
            {PLATFORM_LABELS[link.platform]}
            <ExternalLink aria-hidden className="size-3.5" />
          </a>
        </li>
      ))}
    </ul>
  );
}

export interface SocietyCardProps {
  society: Society;
  competitions: Competition[];
  sessions: Session[];
  /** Organizers are drawn larger on a brand-ink panel, two to a row on wide screens. */
  featured?: boolean;
  headingLevel?: 'h2' | 'h3';
}

/**
 * Society profile: the supplied logo, role, name, the formats it runs (each
 * linked) and its social links.
 */
export function SocietyCard({
  society,
  competitions,
  sessions,
  featured = false,
  headingLevel: Heading = 'h3',
}: SocietyCardProps) {
  const role = society.role === 'organizer' ? 'Organizer' : 'Co-organizer';
  const formats = [
    ...competitions.map((competition) => ({
      key: competition.id,
      label: competition.name,
      to: `/competitions/${competition.slug}`,
    })),
    ...sessions.map((session) => ({
      key: session.id,
      label: `${session.title} (free session)`,
      to: `/sessions#${session.slug}`,
    })),
  ];

  return (
    <article
      className={cn(
        'flex h-full flex-col rounded-[var(--radius-feature)]',
        featured ? 'on-ink p-6 sm:p-10' : 'border border-border bg-surface p-6 sm:p-7',
      )}
    >
      <div
        className={cn(
          'flex gap-5',
          featured ? 'flex-col sm:flex-row sm:items-center sm:gap-8' : 'items-center',
        )}
      >
        <SocietyLogo society={society} size={featured ? '2xl' : 'xl'} />
        <div className="min-w-0">
          <p
            className={cn(
              'text-sm font-semibold',
              featured ? 'text-brand-cyan' : 'text-ink-secondary',
            )}
          >
            {role}
          </p>
          <Heading
            className={cn(
              'mt-1 leading-tight font-bold tracking-[-0.02em] text-ink',
              featured ? 'text-[1.75rem] sm:text-[2.25rem] lg:text-[1.75rem]' : 'text-[1.3125rem]',
            )}
          >
            {society.name}
          </Heading>
          {society.description && (
            <p className="mt-2 text-[0.9375rem] text-ink-secondary">{society.description}</p>
          )}
        </div>
      </div>

      {formats.length > 0 && (
        <div className={cn('border-t border-border pt-5', featured ? 'mt-8' : 'mt-6')}>
          <p className="text-sm font-semibold text-ink-secondary">Runs at BULCATHON</p>
          <ul className={cn('mt-2', featured && 'sm:grid sm:grid-cols-2 sm:gap-x-8')}>
            {formats.map((format) => (
              <li key={format.key}>
                <Link
                  to={format.to}
                  className="group inline-flex min-h-11 items-center gap-1.5 font-semibold text-ink hover:text-link"
                >
                  {format.label}
                  <ArrowUpRight
                    aria-hidden
                    className="size-4 text-ink-muted transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 motion-reduce:transition-none"
                  />
                </Link>
              </li>
            ))}
          </ul>
        </div>
      )}

      <div className="mt-auto pt-5">
        <SocialLinks society={society} />
      </div>
    </article>
  );
}
