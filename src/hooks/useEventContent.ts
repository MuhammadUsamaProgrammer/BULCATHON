import { useContext } from 'react';
import { EventContentContext, type EventContentContextValue } from '@/app/providers/contexts';

export function useEventContent(): EventContentContextValue {
  const value = useContext(EventContentContext);
  if (!value) {
    throw new Error('useEventContent must be used inside <EventContentProvider>.');
  }
  return value;
}
