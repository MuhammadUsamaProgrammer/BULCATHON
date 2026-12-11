import { Ticket } from 'lucide-react';
import { DJ_TICKET_PATH } from '@/app/navigation';
import { DjNightTickets } from '@/components/home/DjNightFeature';
import { PageMeta } from '@/components/layout/PageMeta';
import { ButtonLink } from '@/components/ui/Button';
import { Container } from '@/components/ui/Container';
import { useEventContent } from '@/hooks/useEventContent';

/**
 * Canonical DJ Night page (F04, F10). Official copy and ticket prices only;
 * checkpoint U3 adds the DJ Night FAQ and the rest of the page.
 */
export function DjNightPage() {
  const { content } = useEventContent();
  const { djNight, event } = content;

  return (
    <>
      <PageMeta title={djNight.name} description={djNight.description} />
      <section className="on-ink">
        <Container className="grid gap-12 py-14 sm:py-20 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)] lg:items-start lg:gap-16">
          <div>
            <p className="text-[0.9375rem] font-semibold text-brand-cyan">
              {event.name} {event.edition} · closes the day
            </p>
            <h1 className="mt-3 text-[clamp(3.5rem,2rem+7vw,7.5rem)] leading-[0.88] font-extrabold tracking-[-0.05em] text-white">
              {djNight.name}
            </h1>
            <p className="mt-7 max-w-[36rem] text-lg leading-relaxed text-ink-secondary">
              {djNight.description}
            </p>
            <p className="mt-4 max-w-[36rem] text-[0.9375rem] text-ink-secondary">
              <span className="font-semibold text-white">Who can attend: </span>
              {djNight.attendance}
            </p>
            <ButtonLink
              to={DJ_TICKET_PATH}
              size="lg"
              className="mt-9"
              leadingIcon={<Ticket aria-hidden className="size-5" />}
            >
              Buy DJ Night Ticket
            </ButtonLink>
          </div>
          <DjNightTickets content={content} />
        </Container>
      </section>
    </>
  );
}
