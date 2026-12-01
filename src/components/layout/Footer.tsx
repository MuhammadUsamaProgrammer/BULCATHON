import { AtSign, Mail, MapPin, MessageCircle, CalendarClock } from 'lucide-react';
import { Link } from 'react-router';
import { PRIMARY_NAV, REGISTER_PATH } from '@/app/navigation';
import { Container } from '@/components/ui/Container';
import { getCollaborators, getOrganizer } from '@/domain/content';
import { getEventTiming } from '@/domain/eventDate';
import { useEventContent } from '@/hooks/useEventContent';
import { Wordmark } from './Wordmark';

const footerLinkClass =
  'inline-flex min-h-9 items-center text-sm text-fg-muted transition-colors hover:text-fg';

export function Footer() {
  const { content } = useEventContent();
  const { event } = content;
  const organizer = getOrganizer(content);
  const collaborators = getCollaborators(content);
  const timing = getEventTiming(event.date);
  const { email, whatsapp, instagram } = event.contact;
  const hasContact = Boolean(email || whatsapp || instagram);

  return (
    <footer className="relative mt-24 border-t border-line/80 bg-canvas-alt/40 print:hidden">
      <div aria-hidden className="absolute inset-x-0 top-0 h-px bg-brand opacity-60" />
      <Container className="grid gap-10 py-14 sm:grid-cols-2 lg:grid-cols-4">
        <div className="space-y-4 sm:col-span-2 lg:col-span-1">
          <Wordmark edition={event.edition} className="text-xl" />
          <p className="font-display text-sm font-semibold tracking-[0.3em] text-fg-muted">
            {event.slogan}
          </p>
          <ul className="space-y-2 text-sm text-fg-muted">
            <li className="flex items-start gap-2">
              <CalendarClock aria-hidden className="mt-0.5 size-4 shrink-0 text-cyan" />
              <span>{timing.label}</span>
            </li>
            <li className="flex items-start gap-2">
              <MapPin aria-hidden className="mt-0.5 size-4 shrink-0 text-cyan" />
              <span>
                {event.venue.name} ({event.venue.shortName}), {event.venue.city}
              </span>
            </li>
          </ul>
        </div>

        <nav aria-label="Footer">
          <h2 className="font-display text-sm font-semibold tracking-wider text-fg uppercase">
            Explore
          </h2>
          <ul className="mt-3">
            {PRIMARY_NAV.map((item) => (
              <li key={item.to}>
                <Link to={item.to} className={footerLinkClass}>
                  {item.label}
                </Link>
              </li>
            ))}
            <li>
              <Link to={REGISTER_PATH} className={footerLinkClass}>
                Register
              </Link>
            </li>
          </ul>
        </nav>

        <div>
          <h2 className="font-display text-sm font-semibold tracking-wider text-fg uppercase">
            Societies
          </h2>
          <ul className="mt-3 space-y-1 text-sm text-fg-muted">
            {organizer && (
              <li>
                <Link to="/societies" className={footerLinkClass}>
                  {organizer.shortName} <span className="ml-1.5 text-xs text-cyan">Organizer</span>
                </Link>
              </li>
            )}
            {collaborators.map((society) => (
              <li key={society.id}>
                <Link to="/societies" className={footerLinkClass}>
                  {society.name}
                </Link>
              </li>
            ))}
          </ul>
        </div>

        <div id="footer-contact">
          <h2 className="font-display text-sm font-semibold tracking-wider text-fg uppercase">
            Contact
          </h2>
          {hasContact ? (
            <ul className="mt-3 space-y-2 text-sm">
              {email && (
                <li>
                  <a href={`mailto:${email}`} className={footerLinkClass}>
                    <Mail aria-hidden className="mr-2 size-4 text-cyan" />
                    {email}
                  </a>
                </li>
              )}
              {whatsapp && (
                <li className="flex items-center text-fg-muted">
                  <MessageCircle aria-hidden className="mr-2 size-4 text-cyan" />
                  WhatsApp: {whatsapp}
                </li>
              )}
              {instagram && (
                <li>
                  <a
                    href={instagram.url}
                    className={footerLinkClass}
                    target="_blank"
                    rel="noreferrer noopener"
                  >
                    <AtSign aria-hidden className="mr-2 size-4 text-cyan" />
                    Instagram
                  </a>
                </li>
              )}
            </ul>
          ) : (
            <p className="mt-3 text-sm text-fg-muted">
              Event email, WhatsApp and Instagram details are coming soon.
            </p>
          )}
          <Link to="/faq#contact" className={`${footerLinkClass} mt-2 text-cyan hover:text-white`}>
            FAQ &amp; Contact
          </Link>
        </div>
      </Container>
      <div className="border-t border-line/60">
        <Container className="flex flex-col gap-2 py-6 text-xs text-fg-subtle sm:flex-row sm:items-center sm:justify-between">
          <p>
            {event.name} {event.edition} is organized by {organizer?.name ?? 'GDGoC BULC'}.
          </p>
          <p>{event.eligibility}</p>
        </Container>
      </div>
    </footer>
  );
}
