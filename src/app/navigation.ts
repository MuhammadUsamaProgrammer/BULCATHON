export interface NavItem {
  label: string;
  to: string;
}

/** Primary public navigation, shared by header and footer. */
export const PRIMARY_NAV: NavItem[] = [
  { label: 'Competitions', to: '/competitions' },
  { label: 'Sessions', to: '/sessions' },
  { label: 'Societies', to: '/societies' },
  { label: 'FAQ & Contact', to: '/faq' },
];

export const REGISTER_PATH = '/register';

/** Canonical DJ Night page (the event social). */
export const DJ_NIGHT_PATH = '/dj-night';

/**
 * Direct DJ Night ticket purchase (no competition). Uses the wizard's existing
 * standalone-ticket entry; U4 introduces the DJ-only intent and keeps this
 * link working as an alias.
 */
export const DJ_TICKET_PATH = `${REGISTER_PATH}?mode=social`;

export function registerPathFor(competitionSlug?: string): string {
  return competitionSlug
    ? `${REGISTER_PATH}?competition=${encodeURIComponent(competitionSlug)}`
    : REGISTER_PATH;
}
