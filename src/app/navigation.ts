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

export function registerPathFor(competitionSlug?: string): string {
  return competitionSlug
    ? `${REGISTER_PATH}?competition=${encodeURIComponent(competitionSlug)}`
    : REGISTER_PATH;
}
