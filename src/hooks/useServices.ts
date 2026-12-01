import { useContext } from 'react';
import { ServicesContext } from '@/app/providers/contexts';
import type { Services } from '@/services/contracts';

export function useServices(): Services {
  const services = useContext(ServicesContext);
  if (!services) {
    throw new Error('useServices must be used inside <ServicesProvider>.');
  }
  return services;
}
