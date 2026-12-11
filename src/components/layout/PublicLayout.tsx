import { useEffect, useRef } from 'react';
import { Outlet, ScrollRestoration, useLocation, useMatches } from 'react-router';
import type { RouteHandle } from '@/app/routes';
import { useEventContent } from '@/hooks/useEventContent';
import { Footer } from './Footer';
import { Header } from './Header';
import { PreviewBanner } from './PreviewBanner';

/** Shared shell for all public routes: skip link, header, main and footer. */
export function PublicLayout() {
  const { content } = useEventContent();
  const footerFlush = useMatches().some(
    (match) => (match.handle as RouteHandle | undefined)?.footerFlush === true,
  );
  return (
    <div className="flex min-h-dvh flex-col">
      <a
        href="#main"
        className="sr-only z-50 rounded-md bg-surface-2 px-4 py-3 font-semibold text-fg focus:not-sr-only focus:fixed focus:top-3 focus:left-3"
      >
        Skip to main content
      </a>
      {!content.registration.liveRegistrationEnabled && <PreviewBanner />}
      <Header />
      <MainRegion />
      <Footer flush={footerFlush} />
      <ScrollRestoration />
    </div>
  );
}

/**
 * Moves focus to the main region after client-side navigation so screen
 * reader and keyboard users start at the new page's content.
 */
function MainRegion() {
  const { pathname } = useLocation();
  const mainRef = useRef<HTMLElement>(null);
  const previousPath = useRef(pathname);

  useEffect(() => {
    if (previousPath.current !== pathname) {
      previousPath.current = pathname;
      mainRef.current?.focus({ preventScroll: true });
    }
  }, [pathname]);

  return (
    <main id="main" ref={mainRef} tabIndex={-1} className="flex-1 outline-none">
      <Outlet />
    </main>
  );
}
