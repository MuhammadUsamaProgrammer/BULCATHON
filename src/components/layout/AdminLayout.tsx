import { ArrowLeft, Eye, LayoutDashboard, LogOut, Settings, TicketPercent } from 'lucide-react';
import { Link, Navigate, NavLink, Outlet, ScrollRestoration, useLocation } from 'react-router';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Container } from '@/components/ui/Container';
import { useAdminSession } from '@/hooks/useAdminSession';
import { useEventContent } from '@/hooks/useEventContent';
import { useServices } from '@/hooks/useServices';
import { cn } from '@/lib/cn';
import { isReadOnly } from '@/services/contracts/auth';
import { Wordmark } from './Wordmark';

const ADMIN_NAV = [
  { label: 'Dashboard', to: '/admin', icon: LayoutDashboard, end: true, viewer: true },
  { label: 'Discount codes', to: '/admin/coupons', icon: TicketPercent, end: false, viewer: false },
  { label: 'Settings', to: '/admin/settings', icon: Settings, end: false, viewer: false },
];

/** Screens a read-only viewer may open: the dashboard and registration details. */
const VIEWER_PATH = /^\/admin(\/registrations\/[^/]+)?\/?$/;

/**
 * Shell for organizer screens. The redirect to sign-in is a convenience only:
 * every admin service operation checks the session itself, and Phase 2 must
 * enforce authorization on the server.
 */
export function AdminLayout() {
  const { content } = useEventContent();
  const { auth } = useServices();
  const session = useAdminSession();
  const location = useLocation();

  if (!session) {
    return <Navigate to="/admin/login" replace state={{ from: location.pathname }} />;
  }
  const readOnly = isReadOnly(session);
  // Convenience only: the server refuses every management request from a viewer.
  if (readOnly && !VIEWER_PATH.test(location.pathname)) {
    return <Navigate to="/admin" replace />;
  }

  return (
    <div className="flex min-h-dvh flex-col bg-canvas">
      <a
        href="#admin-main"
        className="sr-only z-50 rounded-md bg-surface-2 px-4 py-3 font-semibold text-fg focus:not-sr-only focus:fixed focus:top-3 focus:left-3"
      >
        Skip to main content
      </a>
      <header className="border-b border-line bg-surface/70 backdrop-blur print:hidden">
        <Container className="flex flex-wrap items-center justify-between gap-3 py-3">
          <div className="flex flex-wrap items-center gap-3">
            <Link to="/admin" className="inline-flex min-h-11 items-center rounded-md text-lg">
              <Wordmark edition={content.event.edition} />
            </Link>
            <span className="text-sm text-fg-muted">Organizer console</span>
            {session.isDemo && <Badge tone="warning">Demo · not real authentication</Badge>}
            {readOnly && (
              <Badge tone="blue">
                <Eye aria-hidden className="size-3.5" />
                Read-only access
              </Badge>
            )}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-sm text-fg-muted">{session.displayName}</span>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => void auth.signOut()}
              leadingIcon={<LogOut aria-hidden className="size-4" />}
            >
              Sign out
            </Button>
            <Link
              to="/"
              className="inline-flex min-h-11 items-center gap-2 px-2 text-sm text-fg-muted hover:text-fg"
            >
              <ArrowLeft aria-hidden className="size-4" />
              Back to site
            </Link>
          </div>
        </Container>
        <Container>
          <nav aria-label="Admin">
            <ul className="-mb-px flex gap-1 overflow-x-auto">
              {ADMIN_NAV.filter((item) => !readOnly || item.viewer).map(
                ({ label, to, icon: Icon, end }) => (
                  <li key={to}>
                    <NavLink
                      to={to}
                      end={end}
                      className={({ isActive }) =>
                        cn(
                          'inline-flex min-h-11 items-center gap-2 border-b-2 px-3 text-sm font-medium whitespace-nowrap transition-colors',
                          isActive
                            ? 'border-cyan text-fg'
                            : 'border-transparent text-fg-muted hover:text-fg',
                        )
                      }
                    >
                      <Icon aria-hidden className="size-4" />
                      {label}
                    </NavLink>
                  </li>
                ),
              )}
            </ul>
          </nav>
        </Container>
      </header>
      <main id="admin-main" tabIndex={-1} className="flex-1 py-10 outline-none">
        <Container>
          <Outlet />
        </Container>
      </main>
      <ScrollRestoration />
    </div>
  );
}
