import { AtSign, Mail, MapPin, MessageCircle, CalendarClock } from 'lucide-react';
import { Link } from 'react-router';
import { LEGAL_NAV, ORGANIZERS_PATH, PRIMARY_NAV, REGISTER_PATH } from '@/app/navigation';
import { Tagline } from '@/components/brand/Tagline';
import { LogoTile } from '@/components/event/SocietyLogo';
import { ButtonLink } from '@/components/ui/Button';
import { Container } from '@/components/ui/Container';
import { getCoOrganizers, getOrganizers, organizerCredit } from '@/domain/content';
import { getEventTiming } from '@/domain/eventDate';
import { useEventContent } from '@/hooks/useEventContent';
import { cn } from '@/lib/cn';
import { Wordmark } from './Wordmark';

const footerLinkClass =
  'inline-flex min-h-10 items-center text-sm text-ink-secondary transition-colors hover:text-ink';
const groupHeadingClass = 'text-sm font-semibold text-ink';

export function Footer({ flush = false }: { flush?: boolean }) {
  const { content } = useEventContent();
  const { event } = content;
  const organizers = getOrganizers(content);
  const coOrganizers = getCoOrganizers(content);
  const timing = getEventTiming(event.date);
  const { email, whatsapp, instagram } = event.contact;
  const hasContact = Boolean(email || whatsapp || instagram);

  return (
    <footer
      className={cn(
        'relative on-ink print:hidden',
        flush ? 'border-t border-border' : 'mt-20 sm:mt-24',
      )}
    >
      <Container className="grid gap-10 border-b border-border py-14 lg:grid-cols-[1.3fr_1fr] lg:items-end">
        <div>
          <Wordmark
            edition={event.edition}
            className="flex-wrap text-[2rem] leading-none min-[360px]:text-[2.5rem] sm:text-6xl"
          />
          <p className="mt-4 text-2xl font-semibold text-ink-secondary sm:text-3xl">
            <Tagline slogan={event.slogan} />
          </p>
        </div>
        <div className="flex flex-col gap-4 lg:items-end">
          <ul className="space-y-2 text-sm text-ink-secondary lg:text-right">
            <li className="flex items-start gap-2 lg:justify-end">
              <CalendarClock aria-hidden className="mt-0.5 size-4 shrink-0 text-accent-mark" />
              <span>{timing.label}</span>
            </li>
            <li className="flex items-start gap-2 lg:justify-end">
              <MapPin aria-hidden className="mt-0.5 size-4 shrink-0 text-accent-mark" />
              <span>
                {event.venue.name} ({event.venue.shortName}), {event.venue.city}
              </span>
            </li>
          </ul>
          <ButtonLink to={REGISTER_PATH} className="self-start lg:self-end">
            Register Now
          </ButtonLink>
        </div>
      </Container>

      <Container className="grid gap-10 py-12 sm:grid-cols-3">
        <nav aria-label="Footer">
          <h2 className={groupHeadingClass}>Explore</h2>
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
          <h2 className={groupHeadingClass}>Organizers</h2>
          <ul className="mt-3">
            {organizers.map((organizer) => (
              <li key={organizer.id}>
                <Link to={ORGANIZERS_PATH} className={footerLinkClass}>
                  {organizer.shortName}
                  <span className="ml-2 text-xs font-semibold text-accent-mark">Organizer</span>
                </Link>
              </li>
            ))}
            {coOrganizers.map((society) => (
              <li key={society.id}>
                <Link to={ORGANIZERS_PATH} className={footerLinkClass}>
                  {society.name}
                </Link>
              </li>
            ))}
          </ul>
        </div>

        <div id="footer-contact">
          <h2 className={groupHeadingClass}>Contact</h2>
          {hasContact ? (
            <ul className="mt-3 space-y-1 text-sm">
              {email && (
                <li>
                  <a href={`mailto:${email}`} className={footerLinkClass}>
                    <Mail aria-hidden className="mr-2 size-4 text-accent-mark" />
                    {email}
                  </a>
                </li>
              )}
              {whatsapp && (
                <li className="flex min-h-10 items-center text-ink-secondary">
                  <MessageCircle aria-hidden className="mr-2 size-4 text-accent-mark" />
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
                    <AtSign aria-hidden className="mr-2 size-4 text-accent-mark" />
                    Instagram
                  </a>
                </li>
              )}
            </ul>
          ) : (
            <p className="mt-3 max-w-xs text-sm text-ink-secondary">
              Event email, WhatsApp and Instagram details are coming soon.
            </p>
          )}
          <Link to="/faq#contact" className={`${footerLinkClass} mt-2 font-semibold text-link`}>
            FAQ &amp; Contact
          </Link>
        </div>
      </Container>
      <div className="border-t border-border">
        <Container className="flex flex-col gap-3 py-6 text-xs text-ink-muted lg:flex-row lg:items-center lg:justify-between lg:gap-8">
          <p className="flex flex-wrap items-center gap-2.5">
            {organizers.map(
              (organizer) =>
                organizer.logo && (
                  <LogoTile key={organizer.id} logo={organizer.logo} alt="" size="xs" />
                ),
            )}
            <span>
              {event.name} {event.edition} is organized by{' '}
              {organizerCredit(content, 'name') || 'its organizing societies'}.
            </span>
          </p>
          <nav aria-label="Legal">
            <ul className="flex flex-wrap gap-x-6">
              {LEGAL_NAV.map((item) => (
                <li key={item.to}>
                  <Link
                    to={item.to}
                    className="inline-flex min-h-10 items-center text-sm text-ink-secondary underline-offset-4 transition-colors hover:text-ink hover:underline"
                  >
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
          <p className="flex items-center gap-2.5">
            {event.venue.logo && <LogoTile logo={event.venue.logo} alt="" size="xs" />}
            Hosted at {event.venue.name}
          </p>
        </Container>
      </div>
    </footer>
  );
}
