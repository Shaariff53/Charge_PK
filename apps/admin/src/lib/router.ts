import { useSyncExternalStore } from 'react';

/**
 * Hash routes (#/listings/abc), so the console works on any static host without rewrite rules.
 * A route is a page name plus an optional id.
 */
export type Page = 'overview' | 'listings' | 'disputes' | 'reports' | 'support' | 'payouts' | 'users';
const PAGES: Page[] = ['overview', 'listings', 'disputes', 'reports', 'support', 'payouts', 'users'];

export interface Route {
  page: Page;
  id: string | null;
}

function parse(hash: string): Route {
  const [page, id] = hash.replace(/^#\/?/, '').split('/');
  const known = PAGES.find((p) => p === page);
  return { page: known ?? 'overview', id: known && id && /^[0-9a-f-]{36}$/i.test(id) ? id : null };
}

const subscribe = (fn: () => void) => {
  window.addEventListener('hashchange', fn);
  return () => window.removeEventListener('hashchange', fn);
};

export function useRoute(): Route {
  const hash = useSyncExternalStore(subscribe, () => window.location.hash);
  return parse(hash);
}

export const href = (page: Page, id?: string | null) => `#/${page}${id ? `/${id}` : ''}`;

export function navigate(page: Page, id?: string | null): void {
  window.location.hash = href(page, id);
}
