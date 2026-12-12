import type { Services } from '../contracts';
import { createLiveAdminService } from './liveAdminService';
import { createLiveAuthService } from './liveAuthService';
import { createLiveContentService } from './liveContentService';
import { createLiveRegistrationService } from './liveRegistrationService';

/** Service registry for the live site (`VITE_DATA_MODE=live`): no demo controls. */
export function createLiveServices(): Services {
  // Signing in or out reloads content, so organizer test mode follows the session.
  const auth = createLiveAuthService(() => content.refresh());
  const content = createLiveContentService(() => auth.getSession() !== null);
  return {
    content,
    registration: createLiveRegistrationService(content, auth),
    auth,
    admin: createLiveAdminService(auth, content),
  };
}
