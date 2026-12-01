import { render } from '@testing-library/react';
import { createMemoryRouter, RouterProvider } from 'react-router';
import { EventContentProvider } from '@/app/providers/EventContentProvider';
import { ServicesProvider } from '@/app/providers/ServicesProvider';
import { routes } from '@/app/routes';
import type { Services } from '@/services/contracts';
import { createMockServices } from '@/services/mock';

/** Renders the full route table at `path` with mock services. */
export function renderApp(path: string, services: Services = createMockServices()) {
  const router = createMemoryRouter(routes, { initialEntries: [path] });
  const utils = render(
    <ServicesProvider services={services}>
      <EventContentProvider>
        <RouterProvider router={router} />
      </EventContentProvider>
    </ServicesProvider>,
  );
  return { ...utils, router };
}
