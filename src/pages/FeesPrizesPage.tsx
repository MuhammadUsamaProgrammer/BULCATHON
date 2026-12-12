import { ArrowRight, Music2, Ticket } from 'lucide-react';
import { Fragment } from 'react';
import { Link } from 'react-router';
import { DJ_NIGHT_PATH, DJ_TICKET_PATH, registerPathFor } from '@/app/navigation';
import { CATEGORY_ART } from '@/components/event/art/palette';
import { PageHeader } from '@/components/layout/PageHeader';
import { PageMeta } from '@/components/layout/PageMeta';
import { ButtonLink } from '@/components/ui/Button';
import { Container } from '@/components/ui/Container';
import { SectionHeading } from '@/components/ui/SectionHeading';
import {
  CATEGORY_LABELS,
  FEE_BASIS_LABELS,
  getPrizeSplit,
  getVisibleCompetitions,
  getVisibleSessions,
} from '@/domain/content';
import { formatPKR } from '@/domain/money';
import {
  COMPETITION_CATEGORIES,
  type AffiliationFee,
  type Competition,
  type PrizeAward,
} from '@/domain/types';
import { useEventContent } from '@/hooks/useEventContent';
import { cn } from '@/lib/cn';

function FeeCell({ fee }: { fee: AffiliationFee }) {
  return (
    <>
      <span className="font-semibold text-ink tabular">{formatPKR(fee.amount)}</span>
      {fee.social === 'included' && (
        <span className="block text-xs text-success">DJ Night included</span>
      )}
    </>
  );
}

function PrizeCell({ award, extra }: { award: PrizeAward; extra?: string | null }) {
  return (
    <>
      <span className="font-semibold text-ink tabular">{formatPKR(award.amount ?? 0)}</span>
      {award.label !== 'Winner' && award.label !== 'Runner-up' && (
        <span className="block text-xs text-ink-secondary">{award.label}</span>
      )}
      {extra && <span className="block text-xs font-medium text-link">+ {extra}</span>}
    </>
  );
}

function perUnit(competition: Competition): string | null {
  const per = competition.prizes.awardedPer;
  return per === 'participant' ? null : `per ${per}`;
}

/**
 * Fees & Prizes: the complete fee table with basis and DJ Night inclusion,
 * prize split and totals, all derived from canonical content. A real table
 * from tablet width up; stacked cards on phones so nothing scrolls sideways.
 */
export function FeesPrizesPage() {
  const { content } = useEventContent();
  const { djNight } = content;
  const competitions = getVisibleCompetitions(content);
  const sessions = getVisibleSessions(content);
  const split = getPrizeSplit(competitions);
  const divisions = COMPETITION_CATEGORIES.map((category) => ({
    category,
    competitions: competitions.filter((competition) => competition.category === category),
  })).filter((division) => division.competitions.length > 0);

  const perGame = competitions
    .filter((competition) => competition.fee.basis === 'per_person_per_game')
    .map((competition) => competition.shortName);
  const bulcIncluded = competitions
    .filter((competition) => competition.fee.bulc.social === 'included')
    .map((competition) => competition.shortName);
  const certificates = competitions.flatMap((competition) =>
    competition.prizes.additional
      .filter((award) => award.amount === null)
      .map(
        (award) =>
          `${competition.shortName} ${award.label} receive ${award.note?.toLowerCase() ?? 'recognition'}`,
      ),
  );

  return (
    <>
      <PageMeta
        title="Fees & Prizes"
        description={`Entry fees, DJ Night tickets and the ${formatPKR(split.total)} prize pool for BULCATHON 2026.`}
      />
      <PageHeader
        eyebrow="Fees & prizes"
        title="Fees & Prizes"
        description="Every fee, what it covers and what each competition awards. Outsider fees include the DJ Night ticket."
      />

      <Container className="py-12 sm:py-16">
        <section aria-labelledby="totals-heading">
          <h2 id="totals-heading" className="sr-only">
            Prize pool
          </h2>
          <dl className="grid gap-px overflow-hidden rounded-[var(--radius-feature)] border border-border bg-border sm:grid-cols-3">
            <div className="flex flex-col-reverse bg-surface p-6 sm:p-8">
              <dt className="mt-2 text-[0.9375rem] text-ink-secondary">
                Total cash prize pool, {formatPKR(split.total / competitions.length)} per
                competition
              </dt>
              <dd className="font-display text-[clamp(2.75rem,2rem+3vw,4rem)] leading-none font-extrabold tracking-[-0.04em] text-primary tabular">
                {formatPKR(split.total)}
              </dd>
            </div>
            <div className="flex flex-col-reverse bg-surface p-6 sm:p-8">
              <dt className="mt-2 text-[0.9375rem] text-ink-secondary">To winners</dt>
              <dd className="font-display text-[clamp(2rem,1.6rem+2vw,3rem)] leading-none font-extrabold tracking-[-0.035em] text-ink tabular">
                {formatPKR(split.winners)}
              </dd>
            </div>
            <div className="flex flex-col-reverse bg-surface p-6 sm:p-8">
              <dt className="mt-2 text-[0.9375rem] text-ink-secondary">To runners-up</dt>
              <dd className="font-display text-[clamp(2rem,1.6rem+2vw,3rem)] leading-none font-extrabold tracking-[-0.035em] text-ink tabular">
                {formatPKR(split.runnersUp)}
              </dd>
            </div>
          </dl>
        </section>

        <section aria-labelledby="fees-heading" className="mt-16">
          <SectionHeading
            id="fees-heading"
            title="Competition fees and prizes"
            description="Fees are per the basis shown. Team and squad fees are paid once per team, at the rate for the team leader’s university, and their prizes are awarded once per team or squad."
          />

          {/* Tablet and desktop: one table. */}
          <div className="mt-8 hidden overflow-hidden rounded-[var(--radius-card)] border border-border bg-surface md:block">
            <table className="w-full text-left text-sm">
              <caption className="sr-only">
                Fees for BULC students and outsiders, fee basis and prizes for every competition
              </caption>
              <thead className="bg-surface-muted text-[0.8125rem] text-ink-secondary">
                <tr>
                  <th scope="col" className="px-4 py-3 font-semibold lg:px-5">
                    Competition
                  </th>
                  <th scope="col" className="px-4 py-3 font-semibold">
                    Fee basis
                  </th>
                  <th scope="col" className="px-4 py-3 font-semibold">
                    BULC students
                  </th>
                  <th scope="col" className="px-4 py-3 font-semibold">
                    Outsiders
                  </th>
                  <th scope="col" className="px-4 py-3 font-semibold">
                    Winner
                  </th>
                  <th scope="col" className="px-4 py-3 font-semibold lg:px-5">
                    Runner-up
                  </th>
                </tr>
              </thead>
              <tbody>
                {divisions.map(({ category, competitions: rows }) => (
                  <Fragment key={category}>
                    <tr className="border-t border-border">
                      <th
                        scope="colgroup"
                        colSpan={6}
                        className="bg-canvas px-4 py-2.5 text-[0.8125rem] font-semibold text-ink lg:px-5"
                      >
                        <span className="inline-flex items-center gap-2">
                          <span
                            aria-hidden
                            className={cn('size-2.5 rounded-full', CATEGORY_ART[category].surface)}
                          />
                          {CATEGORY_LABELS[category]}
                        </span>
                      </th>
                    </tr>
                    {rows.map((competition) => (
                      <tr key={competition.id} className="border-t border-border align-top">
                        <th scope="row" className="px-4 py-3.5 font-semibold lg:px-5">
                          <Link
                            to={`/competitions/${competition.slug}`}
                            className="text-ink hover:text-link"
                          >
                            {competition.name}
                          </Link>
                        </th>
                        <td className="px-4 py-3.5 text-ink-secondary">
                          {FEE_BASIS_LABELS[competition.fee.basis]}
                        </td>
                        <td className="px-4 py-3.5">
                          <FeeCell fee={competition.fee.bulc} />
                        </td>
                        <td className="px-4 py-3.5">
                          <FeeCell fee={competition.fee.outsider} />
                        </td>
                        <td className="px-4 py-3.5">
                          <PrizeCell
                            award={competition.prizes.winner}
                            extra={competition.prizes.opportunityPackage?.shortLabel ?? null}
                          />
                          {perUnit(competition) && (
                            <span className="block text-xs text-ink-muted">
                              {perUnit(competition)}
                            </span>
                          )}
                        </td>
                        <td className="px-4 py-3.5 lg:px-5">
                          <PrizeCell award={competition.prizes.runnerUp} />
                          {perUnit(competition) && (
                            <span className="block text-xs text-ink-muted">
                              {perUnit(competition)}
                            </span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </Fragment>
                ))}
              </tbody>
            </table>
          </div>

          {/* Phones: one card per competition, grouped by division. */}
          <div className="mt-8 space-y-8 md:hidden">
            {divisions.map(({ category, competitions: rows }) => (
              <section key={category} aria-labelledby={`fees-${category}`}>
                <h3
                  id={`fees-${category}`}
                  className="flex items-center gap-2 text-lg font-bold text-ink"
                >
                  <span
                    aria-hidden
                    className={cn('size-2.5 rounded-full', CATEGORY_ART[category].surface)}
                  />
                  {CATEGORY_LABELS[category]}
                </h3>
                <ul className="mt-3 space-y-3">
                  {rows.map((competition) => (
                    <li
                      key={competition.id}
                      className="rounded-[var(--radius-card)] border border-border bg-surface p-4"
                    >
                      <Link
                        to={`/competitions/${competition.slug}`}
                        className="font-semibold text-ink hover:text-link"
                      >
                        {competition.name}
                      </Link>
                      <p className="text-xs text-ink-muted">
                        {FEE_BASIS_LABELS[competition.fee.basis]}
                      </p>
                      <dl className="mt-3 grid grid-cols-2 gap-x-4 gap-y-3 text-sm">
                        <div>
                          <dt className="text-xs text-ink-muted">BULC students</dt>
                          <dd>
                            <FeeCell fee={competition.fee.bulc} />
                          </dd>
                        </div>
                        <div>
                          <dt className="text-xs text-ink-muted">Outsiders</dt>
                          <dd>
                            <FeeCell fee={competition.fee.outsider} />
                          </dd>
                        </div>
                        <div>
                          <dt className="text-xs text-ink-muted">
                            Winner{perUnit(competition) ? `, ${perUnit(competition)}` : ''}
                          </dt>
                          <dd>
                            <PrizeCell
                              award={competition.prizes.winner}
                              extra={competition.prizes.opportunityPackage?.shortLabel ?? null}
                            />
                          </dd>
                        </div>
                        <div>
                          <dt className="text-xs text-ink-muted">
                            Runner-up{perUnit(competition) ? `, ${perUnit(competition)}` : ''}
                          </dt>
                          <dd>
                            <PrizeCell award={competition.prizes.runnerUp} />
                          </dd>
                        </div>
                      </dl>
                    </li>
                  ))}
                </ul>
              </section>
            ))}
          </div>

          <ul className="mt-6 max-w-3xl list-disc space-y-1.5 pl-5 text-[0.9375rem] text-ink-secondary marker:text-ink-muted">
            <li>
              Outsiders&apos; fees include the DJ Night ticket, for every member of a team. BULC
              students buy it separately for {formatPKR(djNight.bulcAddOn)} per person
              {bulcIncluded.length > 0 && `, except ${bulcIncluded.join(', ')} delegates`}.
            </li>
            {perGame.length > 0 && (
              <li>{`${perGame.join(', ').replace(/, ([^,]*)$/, ' and $1')} fees are per game entered.`}</li>
            )}
            {certificates.map((line) => (
              <li key={line}>{line}.</li>
            ))}
            <li>
              Total prize pool: {formatPKR(split.total)} ({formatPKR(split.winners)} to winners,{' '}
              {formatPKR(split.runnersUp)} to runners-up).
            </li>
          </ul>
        </section>

        <div className="mt-16 grid gap-5 lg:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]">
          <section
            aria-labelledby="dj-fees-heading"
            className="rounded-[var(--radius-feature)] on-ink p-6 sm:p-8"
          >
            <h2
              id="dj-fees-heading"
              className="flex items-center gap-2 text-2xl font-bold tracking-[-0.02em] text-white"
            >
              <Music2 aria-hidden className="size-6 text-brand-cyan" />
              {djNight.name} ticket only
            </h2>
            <p className="mt-2 text-[0.9375rem] text-ink-secondary">
              For anyone who wants the closing night without entering a competition. Per person.
            </p>
            <dl className="mt-6 grid grid-cols-2 gap-4">
              <div className="rounded-[var(--radius-card)] bg-surface p-4">
                <dt className="text-sm text-ink-secondary">BULC students</dt>
                <dd className="mt-1 font-display text-3xl font-bold text-white tabular">
                  {formatPKR(djNight.standalone.bulc)}
                </dd>
              </div>
              <div className="rounded-[var(--radius-card)] bg-surface p-4">
                <dt className="text-sm text-ink-secondary">Outsiders</dt>
                <dd className="mt-1 font-display text-3xl font-bold text-white tabular">
                  {formatPKR(djNight.standalone.outsider)}
                </dd>
              </div>
            </dl>
            <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
              <ButtonLink
                to={DJ_TICKET_PATH}
                leadingIcon={<Ticket aria-hidden className="size-4" />}
              >
                Buy DJ Night Ticket
              </ButtonLink>
              <ButtonLink
                to={DJ_NIGHT_PATH}
                variant="secondary"
                trailingIcon={<ArrowRight aria-hidden className="size-4" />}
              >
                About DJ Night
              </ButtonLink>
            </div>
          </section>

          <section
            aria-labelledby="sessions-fees-heading"
            className="rounded-[var(--radius-feature)] border border-border bg-surface p-6 sm:p-8"
          >
            <h2
              id="sessions-fees-heading"
              className="text-2xl font-bold tracking-[-0.02em] text-ink"
            >
              Free sessions
            </h2>
            <p className="mt-2 text-[0.9375rem] text-ink-secondary">
              Free for everyone, BULC students and outsiders. No fee and no ticket.
            </p>
            <ul className="mt-5 divide-y divide-border">
              {sessions.map((session) => (
                <li key={session.id} className="flex items-center justify-between gap-4 py-3">
                  <Link
                    to={`/sessions#${session.slug}`}
                    className="font-semibold text-ink hover:text-link"
                  >
                    {session.title}
                  </Link>
                  <span className="text-sm font-semibold text-success">Free</span>
                </li>
              ))}
            </ul>
            <Link
              to={registerPathFor()}
              className="mt-5 inline-flex min-h-11 items-center gap-2 font-semibold text-link hover:text-ink"
            >
              Register for a competition
              <ArrowRight aria-hidden className="size-4" />
            </Link>
          </section>
        </div>
      </Container>
    </>
  );
}
