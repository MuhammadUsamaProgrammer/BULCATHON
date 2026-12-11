import type { RouteObject } from 'react-router';
import { PublicLayout } from '@/components/layout/PublicLayout';
import { LoadingState } from '@/components/ui/feedback';
import { CompetitionDetailPage } from '@/pages/CompetitionDetailPage';
import { CompetitionsPage } from '@/pages/CompetitionsPage';
import { DjNightPage } from '@/pages/DjNightPage';
import { FAQContactPage } from '@/pages/FAQContactPage';
import { HomePage } from '@/pages/HomePage';
import { NotFoundPage } from '@/pages/NotFoundPage';
import { SessionsPage } from '@/pages/SessionsPage';
import { SocietiesPage } from '@/pages/SocietiesPage';
import { RouteErrorBoundary } from './RouteErrorBoundary';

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
          { path: 'dj-night', element: <DjNightPage /> },
          { path: 'societies', element: <SocietiesPage /> },
          {
            // The wizard is split out so public pages load without it.
            path: 'register',
            lazy: async () => ({
              Component: (await import('@/pages/RegisterPage')).RegisterPage,
            }),
          },
          { path: 'faq', element: <FAQContactPage /> },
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
        path: 'settings',
        lazy: async () => ({
          Component: (await import('@/pages/admin/AdminSettingsPage')).AdminSettingsPage,
        }),
      },
    ],
  },
];
