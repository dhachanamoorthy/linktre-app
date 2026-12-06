import { existsSync, statSync } from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import type { IncomingMessage, ServerResponse } from 'node:http';
import type { Plugin } from 'vite';
import { isDashboardPath } from './src/public/routes.ts';

type Handler = (request: Request) => Promise<Response>;

/** Where the bundled server goes; the e2e tests use their own folder. */
export const SERVER_OUT_DIR = process.env.SERVER_OUT_DIR ?? 'dist-server';

async function serve(handler: Handler, req: IncomingMessage, res: ServerResponse) {
  const response = await handler(new Request(new URL(req.url ?? '/', `http://${req.headers.host}`), { method: req.method }));
  res.writeHead(response.status, Object.fromEntries(response.headers));
  res.end(req.method === 'HEAD' ? undefined : await response.text());
}

/** Does in `vite dev` and `vite preview` what netlify.toml and the Netlify function do in production. */
export function publicPages(): Plugin {
  return {
    name: 'linkpost-public-pages',

    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        const pathname = (req.url ?? '/').split('?')[0];
        if (isDashboardPath(pathname)) {
          req.url = '/app.html';
          return next();
        }
        // Vite's own URLs (/@vite/…, /src/…, files) have an @, a dot or a second segment.
        if (!/^\/([^/.@]*|robots\.txt|sitemap\.xml|llms\.txt)\/?$/.test(pathname)) return next();
        server
          .ssrLoadModule('/server/entry.ts')
          .then((m) => serve(m.default as Handler, req, res))
          .catch(next);
      });
    },

    configurePreviewServer(server) {
      const { root, build } = server.config;
      const bundle = pathToFileURL(path.resolve(root, SERVER_OUT_DIR, 'entry.mjs')).href;
      server.middlewares.use((req, res, next) => {
        const pathname = (req.url ?? '/').split('?')[0];
        if (isDashboardPath(pathname)) {
          req.url = '/app.html';
          return next();
        }
        const file = path.join(root, build.outDir, path.normalize(pathname));
        if (existsSync(file) && statSync(file).isFile()) return next();
        import(bundle).then((m: { default: Handler }) => serve(m.default, req, res)).catch(next);
      });
    },
  };
}
