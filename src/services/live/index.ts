import type { Services } from '../contracts';
import { createLiveAdminService } from './liveAdminService';
import { createLiveAuthService } from './liveAuthService';
import { createLiveContentService } from './liveContentService';
import { createLiveRegistrationService } from './liveRegistrationService';

/** Service registry for the live site (`VITE_DATA_MODE=live`): no demo controls. */
export function createLiveServices(): Services {
  const content = createLiveContentService();
  const auth = createLiveAuthService();
  return {
    content,
    registration: createLiveRegistrationService(content),
    auth,
    admin: createLiveAdminService(auth, content),
  };
}
