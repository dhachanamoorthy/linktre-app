// Renders the landing page and users' public pages. The code is in server/; `npm run build` bundles it.
import handler from '../../dist-server/entry.mjs';

export default (request) => handler(request);

// Netlify reads this without running the file, so it must stay a plain literal.
export const config = {
  path: '/*',
  // Static files (assets, icons) win over this function.
  preferStatic: true,
  // The dashboard: netlify.toml rewrites these to app.html. Keep in step with src/public/routes.ts.
  excludedPath: [
    '/app.html',
    '/assets/*',
    '/login',
    '/login/*',
    '/trees',
    '/trees/*',
    '/profile',
    '/profile/*',
    '/home',
    '/home/*',
  ],
};
