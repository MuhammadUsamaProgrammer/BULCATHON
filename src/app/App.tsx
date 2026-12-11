import { useState } from 'react';
import { createBrowserRouter, RouterProvider } from 'react-router';
import type { Services } from '@/services/contracts';
import { DEMO_REGISTRATIONS } from '@/data/demoFixtures';
import { createMockServices } from '@/services/mock';
import { createLiveServices } from '@/services/live';
import { IS_LIVE_MODE } from './dataMode';
import { AppErrorBoundary } from './AppErrorBoundary';
import { EventContentProvider } from './providers/EventContentProvider';
import { ServicesProvider } from './providers/ServicesProvider';
import { routes } from './routes';

const router = createBrowserRouter(routes);

/**
 * Root component. The demo (default) uses in-memory mock services; a build
 * with `VITE_DATA_MODE=live` uses the server-backed live services.
 */
export function App({ services }: { services?: Services }) {
  const [registry] = useState(
    () =>
      services ??
      (IS_LIVE_MODE
        ? createLiveServices()
        : createMockServices({ registrations: DEMO_REGISTRATIONS, submitLatencyMs: 700 })),
  );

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
