import { Navigate, type RouteObject } from 'react-router';
import { PublicLayout } from '@/components/layout/PublicLayout';
import { LoadingState } from '@/components/ui/feedback';
import { CompetitionDetailPage } from '@/pages/CompetitionDetailPage';
import { CompetitionsPage } from '@/pages/CompetitionsPage';
import { DjNightPage } from '@/pages/DjNightPage';
import { FeesPrizesPage } from '@/pages/FeesPrizesPage';
import { FAQContactPage } from '@/pages/FAQContactPage';
import { HomePage } from '@/pages/HomePage';
import { NotFoundPage } from '@/pages/NotFoundPage';
import { OrganizersPage } from '@/pages/OrganizersPage';
import { RulesPage } from '@/pages/RulesPage';
import { SessionsPage } from '@/pages/SessionsPage';
import { RouteErrorBoundary } from './RouteErrorBoundary';

/** Per-route layout options read by the public layout. */
export interface RouteHandle {
  /** Drop the footer's top margin when a page ends on a full-bleed ink panel. */
  footerFlush?: boolean;
}

/**
 * Application route table. Admin screens are code-split so public visitors
 * never download them.
 */
export const routes: RouteObject[] = [
  {
    path: '/',
    element: <PublicLayout />,
    errorElement: <RouteErrorBoundary />,
    hydrateFallbackElement: <LoadingState />,
    children: [
      {
        // Pathless boundary keeps the header and footer visible on page errors.
        errorElement: <RouteErrorBoundary />,
        children: [
          { index: true, element: <HomePage /> },
          { path: 'competitions', element: <CompetitionsPage /> },
          { path: 'competitions/:slug', element: <CompetitionDetailPage /> },
          { path: 'sessions', element: <SessionsPage /> },
          {
            path: 'dj-night',
            element: <DjNightPage />,
            // The page ends on an ink panel that runs straight into the footer.
            handle: { footerFlush: true } satisfies RouteHandle,
          },
          // The old social URL and the old societies URL keep working.
          { path: 'social', element: <Navigate to="/dj-night" replace /> },
          { path: 'organizers', element: <OrganizersPage /> },
          { path: 'societies', element: <Navigate to="/organizers" replace /> },
          { path: 'fees-prizes', element: <FeesPrizesPage /> },
          { path: 'rules', element: <RulesPage /> },
          {
            // The wizard is split out so public pages load without it.
            path: 'register',
            lazy: async () => ({
              Component: (await import('@/pages/RegisterPage')).RegisterPage,
            }),
          },
          { path: 'faq', element: <FAQContactPage /> },
          {
            // Legal pages are split out; they are long and rarely visited.
            path: 'privacy',
            lazy: async () => ({
              Component: (await import('@/pages/PrivacyPolicyPage')).PrivacyPolicyPage,
            }),
          },
          {
            path: 'terms',
            lazy: async () => ({
              Component: (await import('@/pages/TermsPage')).TermsPage,
            }),
          },
          { path: '*', element: <NotFoundPage /> },
        ],
      },
    ],
  },
  {
    path: '/admin/login',
    errorElement: <RouteErrorBoundary />,
    hydrateFallbackElement: <LoadingState />,
    lazy: async () => ({
      Component: (await import('@/pages/admin/AdminLoginPage')).AdminLoginPage,
    }),
  },
  {
    path: '/admin',
    errorElement: <RouteErrorBoundary />,
    hydrateFallbackElement: <LoadingState />,
    lazy: async () => ({
      Component: (await import('@/components/layout/AdminLayout')).AdminLayout,
    }),
    children: [
      {
        index: true,
        lazy: async () => ({
          Component: (await import('@/pages/admin/AdminDashboardPage')).AdminDashboardPage,
        }),
      },
      {
        path: 'registrations/:id',
        lazy: async () => ({
          Component: (await import('@/pages/admin/AdminRegistrationPage')).AdminRegistrationPage,
        }),
      },
      {
        path: 'coupons',
        lazy: async () => ({
          Component: (await import('@/pages/admin/AdminCouponsPage')).AdminCouponsPage,
        }),
      },
      {
        path: 'settings',
        lazy: async () => ({
          Component: (await import('@/pages/admin/AdminSettingsPage')).AdminSettingsPage,
        }),
      },
    ],
  },
];
