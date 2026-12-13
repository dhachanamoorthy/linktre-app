# linktre-app — dashboard and public pages

One Netlify site with two parts: the **dashboard** (`src/`, below) and the **public pages** (`server/`, see "Public pages"): the landing page at `/` and users' pages at `/<tree name>`.

The dashboard is a single-page app where users sign in and manage their link trees: links (drag to reorder, hide, edit), appearance (profile, theme, socials) with a live phone preview, analytics, sharing (QR code). Vite 8, React 19, TypeScript, MUI 9, TanStack Query 5, React Router 7, Firebase 13 (Auth and Storage only).

**Start with [docs/CODEMAP.md](docs/CODEMAP.md)**: pages, hooks and public-page files, and where each kind of change goes. Update it when you add, move or delete one.

## The Linkpost system

| Repo | Role |
|---|---|
| `../linktre` | NestJS API; contract in `../linktre/docs/api.md` |
| `linktre-app` (this one) | Dashboard and public pages |
| `../linktre-client` | Old Next.js public site, replaced by `server/` here; don't add to it |

Default branch is `master`; branch from and merge into it.

## Commands

```bash
npm ci
npm run dev        # http://localhost:5173 (dashboard at /login, public pages at / and /<name>)
npm run build      # tsc, dashboard → dist/, public-page server → dist-server/entry.mjs
npm run lint
npm run typecheck  # src/ + server/ (tsconfig.json), then e2e/ and tooling (tsconfig.node.json)
npm test           # vitest: src/ and server/ *.test.ts
npm run test:e2e   # Playwright against the whole stack, see "Browser e2e tests"
npm run test:e2e:ui  # same, in Playwright's UI mode
```

`../linktre/scripts/check-all.sh` runs lint, typecheck, unit tests and build in both repos, then both e2e suites (`--quick` skips the e2e).

## Working with agents

`/feature <description>` runs the `feature-builder` agent (plan, tests first, implement, optimise, verify, sync docs) and then the `quality-reviewer` agent, looping until it passes. Definitions: `.claude/agents/`, `.claude/skills/feature/`; guardrails (no push/merge/deploy, no `.env`) in `.claude/settings.json`. The same agents exist in `../linktre`; keep them in step. `../linktre/scripts/verify-changed.sh [--quick]` runs only the checks the change needs.

## Configuration

Copy `.env.example` to `.env`. Vite exposes only `VITE_*` variables, read in `src/lib/config.ts`. For local work against the emulators (`npm run emulators` in `../linktre`), set `VITE_USE_EMULATORS=true` and `VITE_FIREBASE_PROJECT_ID=demo-linktre`.

`VITE_API_URL` is used by both parts and inlined at **build** time. `VITE_PUBLIC_SITE_URL` is optional: by default public pages are on the same site as the dashboard.

Deployed on Netlify (`netlify.toml`). The API's `CORS_ORIGINS` must include this site.

## Layout

```
src/
  main.tsx              providers: MUI theme, notistack, QueryClient, router, AuthProvider
  App.tsx               routes; editor, profile and login are lazy-loaded
  theme.ts              MUI theme (light/dark via colorSchemes), built from design/options.ts
  design/               design config (SHIPPED), motion CSS, dev-only design lab (Alt+D)
  auth/                 AuthProvider (onAuthStateChanged + POST /me/sync), RequireAuth
  lib/
    api.ts              axios client: token per request, one retry on 401, unwraps the envelope, throws ApiError
    queries.ts          ALL server state: query keys, query hooks, mutations (optimistic for links)
    types.ts            API types (mirror the backend)
    firebase.ts         Firebase app, auth, uploadImage()
    validation.ts       URL and name rules matching the API
    schedule.ts         link schedule: isLive (same rule as the API), status chips, datetime-local <-> UTC, useNow()
    socials.ts          social labels and validation
    analytics.ts        labels for the analytics breakdowns (referrer, device, country)
  theme/presets.json    theme presets, button styles, fonts (ids must match the API)
  theme/presets.ts      resolveTheme()
  public/               shared by the dashboard and server/: PublicPage + page.css, SocialIcon, routes.ts
  components/           PhonePreview, LinksPanel, AppearancePanel, AnalyticsPanel, ShareDialog, …
  pages/                LoginPage, TreesPage, TreeEditorPage, ProfilePage, NotFoundPage
```

## Public pages

`server/handler.tsx` is a plain `Request → Response` function that renders HTML with `renderToStaticMarkup`: no React runs in the visitor's browser, so no hooks or event handlers there. The only script is the inline view counter.

| Where | How it runs |
|---|---|
| Netlify | `netlify/functions/public.mjs` imports the bundle in `dist-server/` |
| `vite dev`, `vite preview` | `vite-public-pages.ts` runs the same handler |

Who answers a path: static files first; then the dashboard (`app.html`) for the first segments in `src/public/routes.ts`; everything else is the handler. The dashboard's HTML is `app.html`, not `index.html`, because Netlify would serve a static `index.html` at `/` in place of the landing page. **Adding a dashboard route with a new first segment** means changing `App.tsx`, `src/public/routes.ts`, `netlify.toml`, `netlify/functions/public.mjs` and the API's reserved names; `server/routes.test.ts` fails if they disagree.

Security headers: the dashboard's are `[[headers]]` in `netlify.toml` (one block per dashboard route plus `/app.html`, with `frame-ancestors 'none'` and `X-Frame-Options: DENY`); public and landing pages get `SECURITY_HEADERS` from `server/handler.tsx`, because netlify.toml headers don't reach function responses. Public pages can't be framed either, and their `frame-src` lists only the embed players. No `script-src`/`connect-src` policy yet: Firebase Auth (reCAPTCHA, Google popup) needs a tested allowlist first.

- `server/handler.tsx`: routing, caching, user pages, 404 and 503. `LandingPage.tsx`, `textFiles.ts` (robots, sitemap, llms.txt), `Document.tsx` (the HTML head), `site.ts` (product facts; keep its limits in step with the API), `site.css`.
- User pages are cached by Netlify's CDN for 15 s (then served stale for up to 60 s while refreshing); API failures are a 503 and never cached. So a scheduled link can appear or disappear up to about that late; the API filters by schedule, the page never does.
- "Hide from search engines" (`hideFromSearch`) → `noindex, nofollow` and no structured data. The dashboard itself is always `noindex`.
- The inline view counter POSTs `referrer=<document.referrer>` form-encoded (a CORS simple request, no preflight) to `API/public/trees/:name/view`, once per browser session. The API also ignores bots and repeats by the same visitor (IP + user agent) within 30 minutes, and keeps only the referrer's host.
- Link buttons point to `API/r/:treeId/:linkId`, which counts the click and redirects. Don't link to the raw URL. Section headers and dividers (link `type`) are not links and have no `href`; `type`/`featured` missing from an older API response mean a plain link.
- Social icons link through `socialHref()`: `email` → `mailto:`, `whatsapp` (`+<digits>`) → `https://wa.me/<digits>`. They stay out of the structured data's `sameAs`.
- `PublicPage` is also the dashboard's phone preview: no MUI, hooks or browser APIs in it.
- Put JSON in a `<script>` only through `scriptJson()`, which escapes `<`.
- Marketing copy says "completely free" and "no credit card"; don't promise "no ads" (ads on public pages are planned).
- `public/og.png` (1200×630) is the landing page's share image.

## Conventions

- Server data only through hooks in `lib/queries.ts`; no fetching in components. Add new endpoints to `lib/api.ts` and their types to `lib/types.ts`.
- Errors from mutations show a snackbar (`notistack`); `errorMessage(err)` gives user-safe text.
- Don't call `setState` inside `useEffect` (the React hooks lint rule forbids it); derive state during render instead (see `TreeEditorPage` draft and `useNameCheck`).
- MUI v9 APIs: `slotProps` (not `InputProps`/`inputProps`), Button `loading`, layout with `Box`/`Stack` and CSS grid.
- Images go to Firebase Storage at `profile_pic/{uid}/…` (enforced by `../linktre/storage.rules`, < 2 MB).
- Imports from `react-router` (v7 library mode), not `react-router-dom`.

## Browser e2e tests

`e2e/*.spec.ts`, run by `npm run test:e2e` (`e2e/run.sh`). Needs `node_modules` here and in `../linktre` and Java 21+ (found automatically, see `../linktre/scripts/with-emulators.sh`). It starts the Auth, Firestore and Storage emulators on the test ports from `../linktre/firebase.test.json` (so a dev `npm run emulators` can keep running; the dashboard gets them through `VITE_AUTH_EMULATOR_HOST` / `VITE_STORAGE_EMULATOR_HOST`), then Playwright builds and starts on separate ports, so they don't clash with dev servers:

| Server | URL | Notes |
|---|---|---|
| API (`../linktre`) | http://localhost:8100 | `RATE_LIMIT_DISABLED=true` |
| This repo | http://localhost:5174 | `vite preview` of `dist-e2e/` and `dist-server-e2e/`, built with emulator env |

Projects: `desktop` runs everything; `mobile` (Pixel 7) runs `public-page.spec.ts` and `mobile.spec.ts`. Run one file with `npm run test:e2e -- e2e/links.spec.ts --project=desktop`.

Writing tests:
- Every test makes its own users and trees (`newPhoneUser()`, `seedTree()` in `e2e/helpers.ts`); never share state between tests. Use `uniqueName()` for tree names.
- Sign in through the real UI with `loginWithPhone(page, user.phone)`; codes come from the emulator's `verificationCodes` endpoint.
- Google sign-in uses the emulator's popup: wait for `networkidle`, then press Enter in `#email-input` (clicking its Sign in button does nothing under Playwright).
- Match link rows with `linkRow(page, title)`, not `hasText` (titles also appear inside URLs such as `a.example.com`). Drag with `keyboardMove()`, which pauses between keys for dnd-kit.
- Hooks for tests: `data-testid="link-row"`, `"tree-card"` and `"link-stat"`, `aria-label="Page preview"`, `Reorder <title>` drag handles. Keep them when changing components.
- Test titles must be the same in every worker process, so don't put random values in them.
- Views and clicks are de-duplicated by the API per visitor (IP + user agent, 30 minutes) and requests without a browser user agent count as bots. All tests share one IP, so to count several views or clicks send `headers: { 'User-Agent': visitorUa(n) }` with different `n` (or a browser context with its own `userAgent`).
- Playwright can't intercept the target of a server redirect; to test `/r/...` clicks, `route.fetch({ maxRedirects: 0 })` and then fulfil.

## Known gaps

- The e2e tests run the public pages under `vite preview`, so Netlify's own routing and CDN caching are only exercised by a deploy preview.
- No component tests; logic is covered by the unit tests and the browser e2e suite.
- The main bundle is ~270 kB gzipped (Firebase + MUI).
