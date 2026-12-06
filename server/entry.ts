import { createPublicHandler } from './handler';

/** Built to dist-server/entry.mjs. VITE_ variables are inlined at build time, as in the dashboard. */
const stripSlash = (s: string | undefined) => (s ?? '').replace(/\/+$/, '');

export default createPublicHandler({
  apiUrl: stripSlash(import.meta.env.VITE_API_URL) || 'http://localhost:8000',
  siteUrl: stripSlash(import.meta.env.VITE_PUBLIC_SITE_URL),
});
