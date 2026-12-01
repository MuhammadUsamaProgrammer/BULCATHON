import { createContext } from 'react';
import type { EventContent } from '@/domain/types';
import type { Services } from '@/services/contracts';

export const ServicesContext = createContext<Services | null>(null);

export interface EventContentContextValue {
  content: EventContent;
  /** Re-fetches published content (e.g. after demo settings change). */
  reload: () => Promise<void>;
}

export const EventContentContext = createContext<EventContentContextValue | null>(null);
