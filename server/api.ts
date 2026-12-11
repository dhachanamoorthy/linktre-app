import type { LinkType } from '../src/lib/types';
import { TREE_NAME_PATTERN } from '../src/lib/validation';
import type { PublicPageData } from '../src/public/PublicPage';

/** GET /public/trees/:name, see linktre/docs/api.md. */
export interface PublicTree {
  tree: PublicPageData & {
    id: string;
    name: string;
    /** The owner opted out of search engines: render `noindex`. The API leaves it out of the sitemap. */
    hideFromSearch: boolean;
    updatedAt: string | null;
  };
  /** `type` and `featured` are missing from older API responses (= 'link', false). */
  links: { id: string; type?: LinkType; title: string; url: string; embedUrl?: string | null; featured?: boolean }[];
}

// Netlify stops a function after 10 s; leave room to answer with our own error page.
const TIMEOUT_MS = 8000;

const get = (url: string) => fetch(url, { signal: AbortSignal.timeout(TIMEOUT_MS) });

/** The page with this public name, or null when there is none. Throws when the API fails. */
export async function getPublicTree(apiUrl: string, rawName: string): Promise<PublicTree | null> {
  const name = rawName.toLowerCase();
  if (!TREE_NAME_PATTERN.test(name)) return null;
  const res = await get(`${apiUrl}/public/trees/${name}`);
  if (res.status === 404) return null;
  if (!res.ok) throw new Error(`API responded ${res.status} for "${name}"`);
  return ((await res.json()) as { data: PublicTree }).data;
}

/** Pages that may be indexed (GET /public/sitemap). Throws when the API fails. */
export async function getSitemapPages(apiUrl: string): Promise<{ name: string; updatedAt: string | null }[]> {
  const res = await get(`${apiUrl}/public/sitemap`);
  if (!res.ok) throw new Error(`API responded ${res.status} for the sitemap`);
  return ((await res.json()) as { data: { pages: { name: string; updatedAt: string | null }[] } }).data.pages;
}
