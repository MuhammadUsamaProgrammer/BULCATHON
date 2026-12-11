import { ArrowRight } from 'lucide-react';
import { SessionFeature } from '@/components/event/SessionFeature';
import { AboutInvitation } from '@/components/home/AboutInvitation';
import { DivisionsShowcase } from '@/components/home/DivisionsShowcase';
import { DjNightFeature } from '@/components/home/DjNightFeature';
import { Hero } from '@/components/home/Hero';
import { OrganizersStrip } from '@/components/home/OrganizersStrip';
import { StatsStrip } from '@/components/home/StatsStrip';
import { PageMeta } from '@/components/layout/PageMeta';
import { ButtonLink } from '@/components/ui/Button';
import { Container } from '@/components/ui/Container';
import { SectionHeading } from '@/components/ui/SectionHeading';
import { findSociety, getEventStats, getVisibleSessions } from '@/domain/content';
import { useCompetitionEntries } from '@/hooks/useCompetitionEntries';
import { useEventContent } from '@/hooks/useEventContent';

export function HomePage() {
  const { content } = useEventContent();
  const entries = useCompetitionEntries();
  const stats = getEventStats(content);
  const sessions = getVisibleSessions(content);

  return (
    <>
      <PageMeta />
      <Hero content={content} />
      <StatsStrip content={content} />

      <AboutInvitation content={content} />

      <section aria-labelledby="competitions-heading" className="py-16 sm:py-24">
        <Container>
          <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
            <SectionHeading
              id="competitions-heading"
              eyebrow="Compete"
              title={`${stats.competitionCount} competitions in ${stats.divisionCount} divisions`}
              description="Competitions run in parallel on the day, so pick the one that suits you best. Every competition has a Rs 8,000 prize pool for its winner and runner-up."
            />
            <ButtonLink
              to="/competitions"
              variant="secondary"
              className="self-start lg:self-auto"
              trailingIcon={<ArrowRight aria-hidden className="size-4" />}
            >
              Compare all competitions
            </ButtonLink>
          </div>
          <div className="mt-12">
            <DivisionsShowcase content={content} entries={entries} />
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

      <DjNightFeature content={content} />
      <OrganizersStrip content={content} />
    </>
  );
}
