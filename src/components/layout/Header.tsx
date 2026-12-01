import { Menu, X } from 'lucide-react';
import { useEffect, useId, useRef, useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router';
import { PRIMARY_NAV, REGISTER_PATH } from '@/app/navigation';
import { ButtonLink } from '@/components/ui/Button';
import { Container } from '@/components/ui/Container';
import { useEventContent } from '@/hooks/useEventContent';
import { cn } from '@/lib/cn';
import { Wordmark } from './Wordmark';

const navLinkClass = ({ isActive }: { isActive: boolean }) =>
  cn(
    'relative inline-flex min-h-11 items-center rounded-md px-3 text-sm font-medium transition-colors',
    'after:absolute after:inset-x-3 after:bottom-1 after:h-0.5 after:rounded-full after:bg-brand after:transition-opacity',
    isActive ? 'text-fg after:opacity-100' : 'text-fg-muted after:opacity-0 hover:text-fg',
  );

export function Header() {
  const { content } = useEventContent();
  const location = useLocation();
  const menuId = useId();
  const toggleRef = useRef<HTMLButtonElement>(null);
  // The menu is tied to the location it was opened on, so any navigation
  // (link click, back/forward) closes it without extra effects.
  const [openOnKey, setOpenOnKey] = useState<string | null>(null);
  const isOpen = openOnKey === location.key;
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setOpenOnKey(null);
        toggleRef.current?.focus();
      }
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [isOpen]);

  return (
    <header
      className={cn(
        'sticky top-0 z-40 border-b transition-colors duration-300 print:hidden',
        scrolled || isOpen
          ? 'border-line/80 bg-canvas/85 backdrop-blur-xl'
          : 'border-transparent bg-canvas/40 backdrop-blur-sm',
      )}
    >
      <Container className="flex h-[var(--header-height)] items-center justify-between gap-4">
        <Link
          to="/"
          className="inline-flex min-h-11 items-center rounded-md text-lg sm:text-xl"
          aria-label={`${content.event.name} ${content.event.edition} home`}
        >
          <Wordmark edition={content.event.edition} />
        </Link>

        <nav aria-label="Primary" className="hidden lg:block">
          <ul className="flex items-center gap-1">
            {PRIMARY_NAV.map((item) => (
              <li key={item.to}>
                <NavLink to={item.to} className={navLinkClass}>
                  {item.label}
                </NavLink>
              </li>
            ))}
          </ul>
        </nav>

        <div className="flex items-center gap-2">
          <ButtonLink to={REGISTER_PATH} size="sm" className="hidden sm:inline-flex">
            Register Now
          </ButtonLink>
          <button
            ref={toggleRef}
            type="button"
            className="inline-flex size-11 items-center justify-center rounded-[var(--radius-control)] border border-line-strong text-fg transition hover:border-cyan/60 lg:hidden"
            aria-expanded={isOpen}
            aria-controls={menuId}
            onClick={() => setOpenOnKey(isOpen ? null : location.key)}
          >
            {isOpen ? (
              <X aria-hidden className="size-5" />
            ) : (
              <Menu aria-hidden className="size-5" />
            )}
            <span className="sr-only">{isOpen ? 'Close menu' : 'Open menu'}</span>
          </button>
        </div>
      </Container>

      <div
        id={menuId}
        hidden={!isOpen}
        className="border-t border-line/80 bg-canvas/95 backdrop-blur-xl lg:hidden"
      >
        <Container className="py-4">
          <nav aria-label="Mobile">
            <ul className="flex flex-col gap-1">
              {PRIMARY_NAV.map((item) => (
                <li key={item.to}>
                  <NavLink
                    to={item.to}
                    className={({ isActive }) =>
                      cn(
                        'flex min-h-12 items-center rounded-[var(--radius-control)] px-4 text-base font-medium',
                        isActive
                          ? 'bg-surface-2 text-fg'
                          : 'text-fg-muted hover:bg-surface hover:text-fg',
                      )
                    }
                  >
                    {item.label}
                  </NavLink>
                </li>
              ))}
            </ul>
          </nav>
          <ButtonLink to={REGISTER_PATH} fullWidth className="mt-4">
            Register Now
          </ButtonLink>
        </Container>
      </div>
    </header>
  );
}
