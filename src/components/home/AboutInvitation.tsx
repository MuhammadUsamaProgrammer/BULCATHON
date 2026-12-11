import { Container } from '@/components/ui/Container';
import { Eyebrow } from '@/components/ui/SectionHeading';
import type { EventContent } from '@/domain/types';

/**
 * Official About and Invitation copy (Appendix A, with the reviewers' wording
 * overrides already applied in content). The about line is set as a large
 * editorial statement; the invitation reads as a letter beside it.
 */
export function AboutInvitation({ content }: { content: EventContent }) {
  const { event } = content;
  return (
    <section aria-labelledby="about-heading" className="pt-16 sm:pt-24">
      <Container className="grid gap-10 lg:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)] lg:gap-20">
        <div>
          <Eyebrow className="mb-5">About · {event.editionLabel}</Eyebrow>
          <h2 id="about-heading" className="sr-only">
            About {event.name} {event.edition}
          </h2>
          <p className="font-display text-[clamp(1.375rem,1.05rem+1.2vw,2rem)] leading-[1.25] font-semibold tracking-[-0.02em] text-ink">
            {event.about}
          </p>
        </div>
        <div className="lg:pt-12">
          <h3 className="text-sm font-semibold text-ink-secondary">The invitation</h3>
          <p className="mt-4 border-l-2 border-accent-mark pl-5 text-[1.0625rem] leading-relaxed text-ink-secondary">
            {event.invitation}
          </p>
        </div>
      </Container>
    </section>
  );
}
