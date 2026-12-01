import { ExternalLink } from 'lucide-react';
import { Link } from 'react-router';
import { Badge } from '@/components/ui/Badge';
import { Card } from '@/components/ui/Card';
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

export interface SocietyCardProps {
  society: Society;
  competitions: Competition[];
  sessions: Session[];
  /** Extra activities without their own page (e.g. community programmes). */
  otherActivities?: string[];
  featured?: boolean;
  headingLevel?: 'h2' | 'h3';
}

/** Reusable society profile: logo, role, description, activities and links. */
export function SocietyCard({
  society,
  competitions,
  sessions,
  otherActivities = [],
  featured = false,
  headingLevel: Heading = 'h3',
}: SocietyCardProps) {
  const hasActivities = competitions.length + sessions.length + otherActivities.length > 0;

  return (
    <Card
      className={cn(
        'flex h-full flex-col p-6',
        featured &&
          'border-violet/50 bg-surface-2/80 p-6 shadow-[var(--shadow-glow-violet)] sm:p-8',
      )}
    >
      <div className="flex items-start gap-4">
        <SocietyLogo society={society} size={featured ? 'lg' : 'sm'} />
        <div className="min-w-0">
          <Badge tone={society.role === 'organizer' ? 'cyan' : 'neutral'}>
            {society.role === 'organizer' ? 'Organizer' : 'Collaborator'}
          </Badge>
          <Heading className={cn('mt-2 font-semibold text-fg', featured ? 'text-2xl' : 'text-lg')}>
            {society.name}
          </Heading>
        </div>
      </div>

      <p
        className={cn(
          'mt-4 text-sm',
          society.description ? 'text-fg-muted' : 'text-fg-subtle italic',
        )}
      >
        {society.description ?? 'Description coming soon.'}
      </p>
      <p className="mt-2 text-sm text-fg-muted">{society.activitySummary}.</p>

      {hasActivities && (
        <div className="mt-5">
          <p className="text-xs font-semibold tracking-wider text-fg-subtle uppercase">
            At BULCATHON
          </p>
          <ul className="mt-2 flex flex-wrap gap-2">
            {competitions.map((competition) => (
              <li key={competition.id}>
                <Link
                  to={`/competitions/${competition.slug}`}
                  className="inline-flex min-h-9 items-center rounded-full border border-line-strong px-3 text-sm text-fg-muted transition-colors hover:border-cyan/60 hover:text-fg"
                >
                  {competition.shortName}
                </Link>
              </li>
            ))}
            {sessions.map((session) => (
              <li key={session.id}>
                <Link
                  to={`/sessions#${session.slug}`}
                  className="inline-flex min-h-9 items-center rounded-full border border-line-strong px-3 text-sm text-fg-muted transition-colors hover:border-magenta/60 hover:text-fg"
                >
                  {session.title}
                </Link>
              </li>
            ))}
            {otherActivities.map((activity) => (
              <li
                key={activity}
                className="inline-flex min-h-9 items-center rounded-full border border-dashed border-line-strong px-3 text-sm text-fg-subtle"
              >
                {activity}
              </li>
            ))}
          </ul>
        </div>
      )}

      {society.links.length > 0 && (
        <ul className="mt-5 flex flex-wrap gap-3 border-t border-line pt-4">
          {society.links.map((link) => (
            <li key={link.url}>
              <a
                href={link.url}
                target="_blank"
                rel="noreferrer noopener"
                className="inline-flex min-h-9 items-center gap-1.5 text-sm text-cyan hover:text-white"
              >
                {PLATFORM_LABELS[link.platform]}
                <ExternalLink aria-hidden className="size-3.5" />
                <span className="sr-only">(opens in a new tab)</span>
              </a>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}
