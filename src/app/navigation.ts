export interface NavItem {
  label: string;
  to: string;
}

/** Primary public navigation, shared by header and footer. */
export const PRIMARY_NAV: NavItem[] = [
  { label: 'Competitions', to: '/competitions' },
  { label: 'DJ Night', to: '/dj-night' },
  { label: 'Sessions', to: '/sessions' },
  { label: 'Organizers', to: '/organizers' },
  { label: 'Fees & Prizes', to: '/fees-prizes' },
  { label: 'Rules', to: '/rules' },
  { label: 'FAQ & Contact', to: '/faq' },
];

/** Canonical organizers page; `/societies` redirects here. */
export const ORGANIZERS_PATH = '/organizers';
export const RULES_PATH = '/rules';
export const FEES_PATH = '/fees-prizes';

export const REGISTER_PATH = '/register';

/** Legal pages, linked from the footer on every public page. */
export const PRIVACY_PATH = '/privacy';
export const TERMS_PATH = '/terms';

export const LEGAL_NAV: NavItem[] = [
  { label: 'Privacy Policy', to: PRIVACY_PATH },
  { label: 'Terms & Conditions', to: TERMS_PATH },
];

/** Canonical DJ Night page (the event social). */
export const DJ_NIGHT_PATH = '/dj-night';

/**
 * Direct DJ Night ticket purchase (no competition). Uses the wizard's existing
 * standalone-ticket entry; U4 introduces the DJ-only intent and keeps this
 * link working as an alias.
 */
export const DJ_TICKET_PATH = `${REGISTER_PATH}?mode=dj-night`;

export function registerPathFor(competitionSlug?: string): string {
  return competitionSlug
    ? `${REGISTER_PATH}?competition=${encodeURIComponent(competitionSlug)}`
    : REGISTER_PATH;
}
