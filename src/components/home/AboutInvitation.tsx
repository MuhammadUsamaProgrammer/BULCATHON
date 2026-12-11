import { LogoTile } from '@/components/event/SocietyLogo';
import { Container } from '@/components/ui/Container';
import { Eyebrow } from '@/components/ui/SectionHeading';
import type { EventContent } from '@/domain/types';

/**
 * Official About and Invitation copy (Appendix A, with the reviewers' wording
 * overrides applied in content). About reads as a heading and a comfortable
 * lead paragraph; the invitation is a letter card, its closing line set large
 * and signed with the six societies' marks.
 */
export function AboutInvitation({ content }: { content: EventContent }) {
  const { event, societies } = content;
  const paragraphs = event.invitation;
  const closing = paragraphs.length > 1 ? paragraphs[paragraphs.length - 1] : undefined;
  const body = closing ? paragraphs.slice(0, -1) : paragraphs;

  return (
    <section aria-labelledby="about-heading" className="pt-16 sm:pt-24">
      <Container className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)] lg:items-start lg:gap-16 xl:gap-24">
        <div className="lg:pt-6">
          <Eyebrow className="mb-5">{event.editionLabel}</Eyebrow>
          <h2
            id="about-heading"
            className="text-[2rem] leading-[1.08] font-bold tracking-[-0.03em] text-ink sm:text-[2.5rem]"
          >
            About {event.name} {event.edition}
          </h2>
          <p className="mt-6 max-w-[36rem] text-[1.1875rem] leading-[1.7] text-ink-secondary sm:text-[1.3125rem]">
            {event.about}
          </p>
        </div>

        <article
          aria-labelledby="invitation-heading"
          className="rounded-[var(--radius-feature)] border border-border bg-surface p-6 sm:p-10"
        >
          <h3 id="invitation-heading" className="text-sm font-semibold text-ink-secondary">
            The invitation
          </h3>
          <div className="mt-5 space-y-4 text-[1.0625rem] leading-[1.75] text-ink-secondary">
            {body.map((paragraph, index) => (
              <p key={paragraph} className={index === 0 ? 'font-medium text-ink' : undefined}>
                {paragraph}
              </p>
            ))}
          </div>
          {closing && (
            <p className="mt-6 border-t border-border pt-6 font-display text-[1.375rem] leading-snug font-bold tracking-[-0.015em] text-ink sm:text-[1.625rem]">
              {closing}
            </p>
          )}
          <ul aria-label="From the organizing societies" className="mt-6 flex flex-wrap gap-2">
            {societies.map((society) =>
              society.logo ? (
                <li key={society.id}>
                  <LogoTile logo={society.logo} alt={society.name} size="sm" />
                </li>
              ) : null,
            )}
          </ul>
        </article>
      </Container>
    </section>
  );
}
