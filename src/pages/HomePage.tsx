import { ArrowRight } from 'lucide-react';
import { Link } from 'react-router';
import { CATEGORY_ART } from '@/components/event/art/palette';
import { CATEGORY_ICONS } from '@/components/event/categories';
import { CommunityProgramCard } from '@/components/event/CommunityProgramCard';
import { CompetitionCard } from '@/components/event/CompetitionCard';
import { SessionFeature } from '@/components/event/SessionFeature';
import { SocialTicketHighlight } from '@/components/event/SocialTicketHighlight';
import { SocietyCard } from '@/components/event/SocietyCard';
import { Hero } from '@/components/home/Hero';
import { StatsStrip } from '@/components/home/StatsStrip';
import { PageMeta } from '@/components/layout/PageMeta';
import { ButtonLink } from '@/components/ui/Button';
import { Container } from '@/components/ui/Container';
import { SectionHeading } from '@/components/ui/SectionHeading';
import {
  CATEGORY_LABELS,
  countCompetitionsByCategory,
  findSociety,
  getCollaborators,
  getCompetitionsBySociety,
  getOrganizer,
  getPublicCommunityPrograms,
  getSessionsBySociety,
  getVisibleSessions,
} from '@/domain/content';
import { COMPETITION_CATEGORIES } from '@/domain/types';
import { useCompetitionEntries } from '@/hooks/useCompetitionEntries';
import { useEventContent } from '@/hooks/useEventContent';

export function HomePage() {
  const { content } = useEventContent();
  const entries = useCompetitionEntries();
  const counts = countCompetitionsByCategory(entries.map((entry) => entry.competition));
  const sessions = getVisibleSessions(content);
  const organizer = getOrganizer(content);
  const collaborators = getCollaborators(content);
  const community = getPublicCommunityPrograms(content);

  return (
    <>
      <PageMeta />
      <Hero content={content} />
      <StatsStrip content={content} />

      <section aria-labelledby="competitions-heading" className="py-16 sm:py-24">
        <Container>
          <div className="grid gap-8 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)] lg:items-end lg:gap-16">
            <SectionHeading
              id="competitions-heading"
              eyebrow="Compete"
              title={`${counts.all} competitions. One day.`}
              description="Competitions run in parallel, so pick the one that suits you best. Every competition awards a winner and a runner-up."
            />
            <nav aria-label="Competition categories">
              <p className="mb-3 text-sm font-medium text-ink-muted">Browse by category</p>
              <ul className="flex flex-wrap gap-2">
                {COMPETITION_CATEGORIES.map((category) => {
                  const Icon = CATEGORY_ICONS[category];
                  return (
                    <li key={category}>
                      <Link
                        to={`/competitions?category=${category}`}
                        className="inline-flex min-h-11 items-center gap-2 rounded-full border border-control-border/60 bg-surface px-4 text-sm font-semibold text-ink transition-colors hover:border-ink"
                      >
                        <span
                          aria-hidden
                          className={`size-2.5 rounded-full ${CATEGORY_ART[category].surface}`}
                        />
                        <Icon aria-hidden className="size-4 text-ink-secondary" />
                        {CATEGORY_LABELS[category]}
                        <span className="text-ink-muted tabular">{counts[category]}</span>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </nav>
          </div>

          <ul
            aria-label="All competitions"
            className="mt-12 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 lg:gap-6"
          >
            {entries.map((entry) => (
              <li key={entry.competition.id}>
                <CompetitionCard
                  competition={entry.competition}
                  society={entry.society}
                  socialTicket={content.socialTicket}
                  status={entry.status}
                  availability={entry.availability}
                />
              </li>
            ))}
          </ul>
          <div className="mt-10 flex justify-center">
            <ButtonLink
              to="/competitions"
              variant="secondary"
              trailingIcon={<ArrowRight aria-hidden className="size-4" />}
            >
              Filter all competitions
            </ButtonLink>
          </div>
        </Container>
      </section>

      <section aria-labelledby="sessions-heading" className="bg-surface-muted py-16 sm:py-24">
        <Container>
          <SectionHeading
            id="sessions-heading"
            eyebrow="Talks, free for everyone"
            title={`${sessions.length} free sessions`}
            description="Talks and conversations open to everyone attending BULCATHON."
          />
          <ul className="mt-10 grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)] lg:gap-6">
            {sessions.map((session, index) => (
              <li key={session.id}>
                <SessionFeature
                  session={session}
                  society={findSociety(content, session.societyId)}
                  tone={index % 2 === 0 ? 'ink' : 'amber'}
                />
              </li>
            ))}
          </ul>
        </Container>
      </section>

      <section aria-labelledby="societies-heading" className="py-16 sm:py-24">
        <Container>
          <SectionHeading
            id="societies-heading"
            eyebrow="The societies"
            title="Organized by students, for students"
          />
          <div className="mt-10 grid gap-5 lg:grid-cols-[1.1fr_2fr]">
            {organizer && (
              <SocietyCard
                society={organizer}
                featured
                competitions={getCompetitionsBySociety(content, organizer.id)}
                sessions={getSessionsBySociety(content, organizer.id)}
              />
            )}
            <ul className="grid gap-5 sm:grid-cols-2">
              {collaborators.map((society) => (
                <li key={society.id}>
                  <SocietyCard
                    society={society}
                    competitions={getCompetitionsBySociety(content, society.id)}
                    sessions={getSessionsBySociety(content, society.id)}
                  />
                </li>
              ))}
            </ul>
          </div>
        </Container>
      </section>

      <SocialTicketHighlight content={content} />

      {community.length > 0 && (
        <section aria-labelledby="community-heading" className="pb-20">
          <Container>
            <SectionHeading
              id="community-heading"
              eyebrow="Community"
              title="Beyond the competitions"
            />
            <div className="mt-10 space-y-5">
              {community.map((program) => (
                <CommunityProgramCard
                  key={program.id}
                  program={program}
                  society={findSociety(content, program.societyId)}
                />
              ))}
            </div>
          </Container>
        </section>
      )}
    </>
  );
}
