import { ArrowRight, ChevronRight, Download, FileText, Gift, Trophy, Users } from 'lucide-react';
import { Link, useParams } from 'react-router';
import { RULES_PATH } from '@/app/navigation';
import { CATEGORY_TONES } from '@/components/event/categories';
import { CompetitionRegisterCta } from '@/components/event/CompetitionRegisterCta';
import { ContentSectionView } from '@/components/event/ContentSectionView';
import { FeeTable } from '@/components/event/FeeTable';
import { EVENT_ICONS } from '@/components/event/icons';
import { RegistrationStatusBadge } from '@/components/event/RegistrationStatusBadge';
import { SocietyLogo } from '@/components/event/SocietyLogo';
import { PageMeta } from '@/components/layout/PageMeta';
import { Badge } from '@/components/ui/Badge';
import { buttonClasses } from '@/components/ui/buttonStyles';
import { Notice } from '@/components/ui/Notice';
import { Card } from '@/components/ui/Card';
import { Container } from '@/components/ui/Container';
import { CATEGORY_LABELS } from '@/domain/content';
import { describePrizes } from '@/domain/feeDisplay';
import type { Competition, CompetitionSections } from '@/domain/types';
import { useCompetitionEntries } from '@/hooks/useCompetitionEntries';
import { useEventContent } from '@/hooks/useEventContent';
import { cn } from '@/lib/cn';
import { NotFoundPage } from './NotFoundPage';

/** The brief's competition template. Sections the organizers did not supply are omitted. */
const SECTION_ORDER: { key: keyof CompetitionSections; title: string }[] = [
  { key: 'overview', title: 'Overview' },
  { key: 'rules', title: 'Rules' },
  { key: 'submission', title: 'Submission' },
  { key: 'judging', title: 'Judging and scoring' },
];

function teamSizeLabel(competition: Competition): string | null {
  const { entry } = competition;
  if (entry.kind !== 'team') return null;
  return entry.minMembers === entry.maxMembers
    ? `Exactly ${entry.maxMembers} members, including the captain`
    : `${entry.minMembers}–${entry.maxMembers} members, including the captain`;
}

export function CompetitionDetailPage() {
  const { slug } = useParams();
  const { content } = useEventContent();
  const entries = useCompetitionEntries();
  const entry = entries.find((candidate) => candidate.competition.slug === slug);

  if (!entry) {
    return <NotFoundPage />;
  }

  const { competition, society, status } = entry;
  const Icon = EVENT_ICONS[competition.icon];
  const prizes = describePrizes(competition);
  const teamSize = teamSizeLabel(competition);
  const siblings = competition.groupId
    ? entries.filter(
        (candidate) =>
          candidate.competition.groupId === competition.groupId &&
          candidate.competition.id !== competition.id,
      )
    : [];
  const opportunity = competition.prizes.opportunityPackage;

  return (
    <>
      <PageMeta title={competition.name} description={competition.summary} />

      <section className="relative overflow-hidden border-b border-line/60">
        <Container className="relative py-10 sm:py-14">
          <nav aria-label="Breadcrumb">
            <ol className="flex flex-wrap items-center gap-1 text-sm text-fg-subtle">
              <li>
                <Link to="/competitions" className="inline-flex min-h-9 items-center hover:text-fg">
                  Competitions
                </Link>
              </li>
              <li aria-hidden>
                <ChevronRight className="size-4" />
              </li>
              <li aria-current="page" className="text-fg-muted">
                {competition.shortName}
              </li>
            </ol>
          </nav>

          <div className="mt-6 flex flex-wrap items-center gap-2">
            <Badge tone={CATEGORY_TONES[competition.category]}>
              {CATEGORY_LABELS[competition.category]}
            </Badge>
            {competition.groupId === 'gaming-arena' && <Badge>Gaming Arena</Badge>}
            <RegistrationStatusBadge status={status} />
          </div>

          <div className="mt-5 flex items-start gap-4 sm:gap-5">
            <span className="hidden size-16 shrink-0 items-center justify-center rounded-2xl border border-line-strong bg-surface-3 text-cyan sm:inline-flex">
              <Icon aria-hidden className="size-8" />
            </span>
            <div className="min-w-0">
              <h1 className="text-3xl font-bold text-fg sm:text-5xl">{competition.name}</h1>
              {competition.tagline && (
                <p className="mt-3 font-display text-xl font-semibold text-gradient sm:text-2xl">
                  {competition.tagline}
                </p>
              )}
            </div>
          </div>
          <p className="mt-5 max-w-3xl text-lg text-fg-muted">{competition.summary}</p>

          {society && (
            <p className="mt-6 flex items-center gap-3 text-sm text-fg-muted">
              <SocietyLogo society={society} size="sm" />
              <span>
                {competition.societyCredit === 'powered' ? 'Powered by' : 'Organized by'}{' '}
                <Link
                  to="/organizers"
                  className="font-semibold text-fg underline decoration-line-strong underline-offset-4 hover:text-cyan"
                >
                  {society.name}
                </Link>
              </span>
            </p>
          )}

          <div className="mt-8 max-w-md">
            <CompetitionRegisterCta competition={competition} status={status} />
          </div>
        </Container>
      </section>

      <Container className="grid grid-cols-[minmax(0,1fr)] gap-10 py-12 lg:grid-cols-[minmax(0,1fr)_24rem]">
        <div className="space-y-12">
          {SECTION_ORDER.filter(
            ({ key }) => key === 'overview' || competition.sections[key] !== null,
          ).map(({ key, title }) => (
            <section key={key} aria-labelledby={`section-${key}`}>
              <h2 id={`section-${key}`} className="mb-4 text-2xl font-bold text-fg">
                {title}
              </h2>
              <ContentSectionView section={competition.sections[key]} />
              {key === 'rules' && competition.rulesDocument && (
                <div className="mt-6 flex flex-col gap-3 rounded-[var(--radius-card)] border border-border bg-surface p-5 sm:flex-row sm:items-center sm:justify-between">
                  <div className="flex items-start gap-3">
                    <FileText aria-hidden className="mt-0.5 size-5 shrink-0 text-cyan" />
                    <p className="text-sm text-fg-muted">{competition.rulesDocument.description}</p>
                  </div>
                  <a
                    href={competition.rulesDocument.href}
                    download
                    className={cn(
                      buttonClasses({ variant: 'secondary', size: 'sm' }),
                      'w-full shrink-0 whitespace-normal sm:w-auto',
                    )}
                  >
                    <Download aria-hidden className="size-4" />
                    {competition.rulesDocument.label}
                  </a>
                </div>
              )}
            </section>
          ))}

          {opportunity && (
            <section aria-labelledby="section-opportunity">
              <Card className="border-cyan/30 p-6 sm:p-8">
                <h2
                  id="section-opportunity"
                  className="flex items-center gap-2 text-2xl font-bold text-fg"
                >
                  <Gift aria-hidden className="size-6 text-cyan" />
                  {opportunity.title}
                </h2>
                <p className="mt-2 text-fg-muted">
                  Awarded to the winning team, in addition to the cash prize.
                </p>
                <ul className="mt-5 space-y-3">
                  {opportunity.items.map((item) => (
                    <li key={item} className="flex items-start gap-3 text-fg-muted">
                      <span aria-hidden className="mt-2 size-1.5 shrink-0 rounded-full bg-cyan" />
                      {item}
                    </li>
                  ))}
                </ul>
                {opportunity.context && <p className="mt-5 text-fg-muted">{opportunity.context}</p>}
                <p className="mt-5 text-sm text-fg-subtle">{opportunity.disclaimer}</p>
              </Card>
            </section>
          )}

          {siblings.length > 0 && (
            <section aria-labelledby="section-arena">
              <h2 id="section-arena" className="text-2xl font-bold text-fg">
                More from the Gaming Arena
              </h2>
              <p className="mt-2 text-fg-muted">
                Each game is registered and paid for separately and has its own prizes.
              </p>
              <ul className="mt-5 grid gap-3 sm:grid-cols-3">
                {siblings.map(({ competition: sibling }) => {
                  const SiblingIcon = EVENT_ICONS[sibling.icon];
                  return (
                    <li key={sibling.id}>
                      <Link
                        to={`/competitions/${sibling.slug}`}
                        className="flex min-h-14 items-center gap-3 rounded-xl border border-line bg-surface/70 px-4 py-3 text-fg transition-colors hover:border-emerald-400/50"
                      >
                        <SiblingIcon aria-hidden className="size-5 text-emerald-300" />
                        {sibling.shortName}
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </section>
          )}

          <section
            aria-labelledby="section-general-rules"
            className="rounded-[var(--radius-card)] border border-border bg-surface-muted p-6"
          >
            <h2 id="section-general-rules" className="text-xl font-bold text-ink">
              General rules also apply
            </h2>
            <p className="mt-2 text-ink-secondary">
              Eligibility, integrity, conduct and the other event-wide rules apply to every
              competition. Where this competition&apos;s own rules differ, its own rules apply.
            </p>
            <ul className="mt-3 flex flex-wrap gap-x-5">
              {content.generalRules.slice(0, 4).map((rule) => (
                <li key={rule.id}>
                  <Link
                    to={`${RULES_PATH}#${rule.id}`}
                    className="inline-flex min-h-11 items-center text-sm font-semibold text-link hover:text-ink"
                  >
                    {rule.title}
                  </Link>
                </li>
              ))}
            </ul>
            <Link
              to={RULES_PATH}
              className="mt-1 inline-flex min-h-11 items-center gap-2 font-semibold text-ink hover:text-link"
            >
              Read all general rules
              <ArrowRight aria-hidden className="size-4" />
            </Link>
          </section>
        </div>

        <aside aria-labelledby="key-facts-heading" className="lg:sticky lg:top-24 lg:self-start">
          <Card className="space-y-6 p-6">
            <h2 id="key-facts-heading" className="text-xl font-bold text-fg">
              Key facts
            </h2>
            <dl className="space-y-4 text-sm">
              <div>
                <dt className="sr-only">Entry</dt>
                <dd className="flex gap-3">
                  <Users aria-hidden className="mt-0.5 size-4 shrink-0 text-cyan" />
                  <span>
                    <span className="font-medium text-fg">{competition.entry.label}</span>
                    {teamSize && <span className="block text-fg-muted">{teamSize}</span>}
                  </span>
                </dd>
              </div>
            </dl>

            <div>
              <h3 className="mb-2 text-sm font-semibold text-fg">Registration fee</h3>
              <FeeTable competition={competition} djNight={content.djNight} />
            </div>

            <div>
              <h3 className="mb-2 flex items-center gap-2 text-sm font-semibold text-fg">
                <Trophy aria-hidden className="size-4 text-cyan" />
                Prizes
              </h3>
              <dl className="divide-y divide-line rounded-xl border border-line">
                {prizes.lines.map((line) => (
                  <div key={line.label} className="flex justify-between gap-4 px-3 py-2.5 text-sm">
                    <dt className="text-fg-muted">{line.label}</dt>
                    <dd className="text-right font-semibold text-fg">{line.value}</dd>
                  </div>
                ))}
              </dl>
              {prizes.awardNote && (
                <p className="mt-2 text-xs text-fg-subtle">{prizes.awardNote}</p>
              )}
            </div>

            {competition.submissionNotice && (
              <Notice tone="info" title="Pitch deck">
                {competition.submissionNotice}
              </Notice>
            )}

            <CompetitionRegisterCta competition={competition} status={status} fullWidth />
          </Card>
        </aside>
      </Container>
    </>
  );
}
