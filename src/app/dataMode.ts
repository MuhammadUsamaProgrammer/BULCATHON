/**
 * Which services the site uses, fixed at build time by `VITE_DATA_MODE`:
 * `demo` (default) runs the in-browser demo; `live` talks to the server API.
 * Real registration additionally needs the server's own live switch.
 */
export type DataMode = 'demo' | 'live';

export const DATA_MODE: DataMode = import.meta.env.VITE_DATA_MODE === 'live' ? 'live' : 'demo';

export const IS_LIVE_MODE = DATA_MODE === 'live';
