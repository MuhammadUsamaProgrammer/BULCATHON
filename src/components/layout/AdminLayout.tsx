import { ArrowLeft, LayoutDashboard, Settings } from 'lucide-react';
import { Link, NavLink, Outlet, ScrollRestoration } from 'react-router';
import { Badge } from '@/components/ui/Badge';
import { Container } from '@/components/ui/Container';
import { useEventContent } from '@/hooks/useEventContent';
import { cn } from '@/lib/cn';
import { Wordmark } from './Wordmark';

const ADMIN_NAV = [
  { label: 'Dashboard', to: '/admin', icon: LayoutDashboard, end: true },
  { label: 'Settings', to: '/admin/settings', icon: Settings, end: false },
];

/** Shell for organizer screens. Phase 1 is a clearly labelled demo. */
export function AdminLayout() {
  const { content } = useEventContent();

  return (
    <div className="flex min-h-dvh flex-col bg-canvas">
      <a
        href="#admin-main"
        className="sr-only z-50 rounded-md bg-surface-2 px-4 py-3 font-semibold text-fg focus:not-sr-only focus:fixed focus:top-3 focus:left-3"
      >
        Skip to main content
      </a>
      <header className="border-b border-line bg-surface/70 backdrop-blur">
        <Container className="flex flex-wrap items-center justify-between gap-3 py-3">
          <div className="flex flex-wrap items-center gap-3">
            <Link to="/admin" className="inline-flex min-h-11 items-center rounded-md text-lg">
              <Wordmark edition={content.event.edition} />
            </Link>
            <span className="text-sm text-fg-muted">Organizer console</span>
            <Badge tone="warning">Demo · not real authentication</Badge>
          </div>
          <Link
            to="/"
            className="inline-flex min-h-11 items-center gap-2 text-sm text-fg-muted hover:text-fg"
          >
            <ArrowLeft aria-hidden className="size-4" />
            Back to site
          </Link>
        </Container>
        <Container>
          <nav aria-label="Admin">
            <ul className="-mb-px flex gap-1">
              {ADMIN_NAV.map(({ label, to, icon: Icon, end }) => (
                <li key={to}>
                  <NavLink
                    to={to}
                    end={end}
                    className={({ isActive }) =>
                      cn(
                        'inline-flex min-h-11 items-center gap-2 border-b-2 px-3 text-sm font-medium transition-colors',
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
              ))}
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
