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
    'relative inline-flex min-h-11 items-center rounded-md px-3.5 text-[0.9375rem] font-medium transition-colors',
    'after:absolute after:inset-x-3.5 after:-bottom-[0.8125rem] after:h-0.5 after:bg-accent-mark after:transition-opacity',
    isActive ? 'text-ink after:opacity-100' : 'text-ink-secondary after:opacity-0 hover:text-ink',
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
        'sticky top-0 z-40 border-b on-ink transition-[border-color,box-shadow] duration-200 print:hidden',
        scrolled || isOpen
          ? 'border-border shadow-[0_8px_24px_-16px_rgb(0_0_0/0.6)]'
          : 'border-transparent',
      )}
    >
      <Container className="flex h-[var(--header-height)] items-center justify-between gap-4">
        <Link
          to="/"
          className="inline-flex min-h-11 items-center rounded-md text-xl sm:text-[1.375rem]"
        >
          <Wordmark edition={content.event.edition} />
          <span className="sr-only">, home</span>
        </Link>

        <nav aria-label="Primary" className="hidden lg:block">
          <ul className="flex items-center gap-0.5">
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
            className="inline-flex size-11 items-center justify-center rounded-[var(--radius-control)] border border-control-border text-ink transition-colors hover:border-ink lg:hidden"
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

      <div id={menuId} hidden={!isOpen} className="border-t border-border lg:hidden">
        <Container className="py-4">
          <nav aria-label="Mobile">
            <ul className="flex flex-col gap-1">
              {PRIMARY_NAV.map((item) => (
                <li key={item.to}>
                  <NavLink
                    to={item.to}
                    className={({ isActive }) =>
                      cn(
                        'flex min-h-12 items-center gap-3 rounded-[var(--radius-control)] px-4 font-display text-lg font-semibold',
                        isActive
                          ? 'bg-surface text-ink before:h-4 before:w-1 before:bg-accent-mark'
                          : 'text-ink-secondary hover:bg-surface hover:text-ink',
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
