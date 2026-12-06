# linktre-app — dashboard

Single-page app where users sign in and manage their link trees: links (drag to reorder, hide, edit), appearance (profile, theme, socials) with a live phone preview, analytics, sharing (QR code). Vite 8, React 19, TypeScript, MUI 9, TanStack Query 5, React Router 7, Firebase 13 (Auth and Storage only).

## The Linkpost system

| Repo | Role |
|---|---|
| `../linktre` | NestJS API; contract in `../linktre/docs/api.md` |
| `linktre-app` (this one) | Dashboard |
| `../linktre-client` | Public page at `/<tree name>` |

Default branch is `development`; branch from and merge into it.

## Commands

```bash
npm ci
npm run dev        # http://localhost:5173
npm run build      # tsc + vite build → dist/
npm run lint
npm run typecheck  # src/ and e2e/ (tsconfig.e2e.json)
npm test           # vitest: src/**/*.test.ts (pure functions)
npm run test:e2e   # Playwright against the whole stack, see "Browser e2e tests"
npm run test:e2e:ui  # same, in Playwright's UI mode
```

`../linktre/scripts/check-all.sh` runs lint, typecheck, unit tests and build in all three repos, then both e2e suites (`--quick` skips the e2e).

## Configuration

Copy `.env.example` to `.env`. Vite exposes only `VITE_*` variables, read in `src/lib/config.ts`. For local work against the emulators (`npm run emulators` in `../linktre`), set `VITE_USE_EMULATORS=true` and `VITE_FIREBASE_PROJECT_ID=demo-linktre`.

Deployed on Netlify: `netlify.toml` builds to `dist/`; `public/_redirects` is the SPA fallback.

## Layout

```
src/
  main.tsx              providers: MUI theme, notistack, QueryClient, router, AuthProvider
  App.tsx               routes; editor, profile and login are lazy-loaded
  theme.ts              MUI theme (light/dark via colorSchemes)
  auth/                 AuthProvider (onAuthStateChanged + POST /me/sync), RequireAuth
  lib/
    api.ts              axios client: token per request, one retry on 401, unwraps the envelope, throws ApiError
    queries.ts          ALL server state: query keys, query hooks, mutations (optimistic for links)
    types.ts            API types (mirror the backend)
    firebase.ts         Firebase app, auth, uploadImage()
    validation.ts       URL and name rules matching the API
    socials.ts          social labels and validation
  theme/presets.json    theme presets, button styles, fonts; COPY of linktre-client/theme/presets.json
  theme/presets.ts      resolveTheme(): same logic as linktre-client/lib/theme.ts
  components/           PhonePreview, LinksPanel, AppearancePanel, AnalyticsPanel, ShareDialog, …
  pages/                LoginPage, TreesPage, TreeEditorPage, ProfilePage, NotFoundPage
```

## Conventions

- Server data only through hooks in `lib/queries.ts`; no fetching in components. Add new endpoints to `lib/api.ts` and their types to `lib/types.ts`.
- Errors from mutations show a snackbar (`notistack`); `errorMessage(err)` gives user-safe text.
- Don't call `setState` inside `useEffect` (the React hooks lint rule forbids it); derive state during render instead (see `TreeEditorPage` draft and `useNameCheck`).
- MUI v9 APIs: `slotProps` (not `InputProps`/`inputProps`), Button `loading`, layout with `Box`/`Stack` and CSS grid.
- `PhonePreview` must look like the public page (`linktre-client/app/[name]/page.tsx`); change them together, and keep both `presets.json` copies identical.
- Images go to Firebase Storage at `profile_pic/{uid}/…` (enforced by `../linktre/storage.rules`, < 2 MB).
- Imports from `react-router` (v7 library mode), not `react-router-dom`.

## Browser e2e tests

`e2e/*.spec.ts`, run by `npm run test:e2e` (`e2e/run.sh`). Needs `node_modules` in all three repos and Java 21+ (found automatically, see `../linktre/scripts/with-emulators.sh`). It starts the Auth, Firestore and Storage emulators on the test ports from `../linktre/firebase.test.json` (so a dev `npm run emulators` can keep running; the dashboard gets them through `VITE_AUTH_EMULATOR_HOST` / `VITE_STORAGE_EMULATOR_HOST`), then Playwright builds and starts on separate ports, so they don't clash with dev servers:

| Server | URL | Notes |
|---|---|---|
| API (`../linktre`) | http://localhost:8100 | `RATE_LIMIT_DISABLED=true` |
| Public site (`../linktre-client`) | http://localhost:3101 | built into `.next-e2e/` |
| Dashboard | http://localhost:5174 | built into `dist-e2e/` with emulator env |

Projects: `desktop` runs everything; `mobile` (Pixel 7) runs `public-page.spec.ts` and `mobile.spec.ts`. Run one file with `npm run test:e2e -- e2e/links.spec.ts --project=desktop`.

Writing tests:
- Every test makes its own users and trees (`newPhoneUser()`, `seedTree()` in `e2e/helpers.ts`); never share state between tests. Use `uniqueName()` for tree names: the public site caches pages by name for 15 s, even across runs.
- Sign in through the real UI with `loginWithPhone(page, user.phone)`; codes come from the emulator's `verificationCodes` endpoint.
- Google sign-in uses the emulator's popup: wait for `networkidle`, then press Enter in `#email-input` (clicking its Sign in button does nothing under Playwright).
- Match link rows with `linkRow(page, title)`, not `hasText` (titles also appear inside URLs such as `a.example.com`). Drag with `keyboardMove()`, which pauses between keys for dnd-kit.
- Hooks for tests: `data-testid="link-row"` and `"tree-card"`, `aria-label="Page preview"`, `Reorder <title>` drag handles. Keep them when changing components.
- Test titles must be the same in every worker process, so don't put random values in them.
- Playwright can't intercept the target of a server redirect; to test `/r/...` clicks, `route.fetch({ maxRedirects: 0 })` and then fulfil.

## Known gaps

- No component tests; logic is covered by `src/lib/*.test.ts` and the browser e2e suite.
- The main bundle is ~270 kB gzipped (Firebase + MUI).
