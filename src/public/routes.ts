/**
 * First path segments that belong to the dashboard (the single-page app in app.html). Every other path is
 * rendered by the public-page server. Three places must agree, and server/routes.test.ts checks them:
 * this list, netlify.toml (rewrites to app.html) and netlify/functions/public.mjs (excludedPath).
 * The API must also reserve these as tree names.
 */
export const DASHBOARD_ROUTES = ['login', 'trees', 'profile', 'home'] as const;

export const isDashboardPath = (pathname: string) =>
  (DASHBOARD_ROUTES as readonly string[]).includes(pathname.split('/')[1]);
