import { useState } from 'react';
import { createBrowserRouter, RouterProvider } from 'react-router';
import type { Services } from '@/services/contracts';
import { createMockServices } from '@/services/mock';
import { AppErrorBoundary } from './AppErrorBoundary';
import { EventContentProvider } from './providers/EventContentProvider';
import { ServicesProvider } from './providers/ServicesProvider';
import { routes } from './routes';

const router = createBrowserRouter(routes);

/**
 * Root component. Phase 1 wires mock services; Phase 2 replaces
 * `createMockServices` with the Firebase-backed registry.
 */
export function App({ services }: { services?: Services }) {
  const [registry] = useState(() => services ?? createMockServices());

  return (
    <AppErrorBoundary>
      <ServicesProvider services={registry}>
        <EventContentProvider>
          <RouterProvider router={router} />
        </EventContentProvider>
      </ServicesProvider>
    </AppErrorBoundary>
  );
}
