# Code map: linktre-app (dashboard + public pages)

Read this first to find where a change goes. Conventions are in [AGENTS.md](../AGENTS.md); the API contract is `../../linktre/docs/api.md`. Paths are relative to this repo.

Two programs share one repo and one deploy:

| Part | Entry | Runs | React in the browser? |
|---|---|---|---|
| Dashboard (SPA) | `app.html` → `src/main.tsx` | browser | yes |
| Public pages (landing, `/<name>`, robots, sitemap, llms.txt) | `server/handler.tsx` | Netlify function / vite dev middleware | **no** (static HTML) |

`src/public/` is the only code both use. Keep it free of MUI, hooks and browser APIs.

## Dashboard routes → code

| Path | Page | Main pieces |
|---|---|---|
| `/login` | `src/pages/LoginPage.tsx` | Google and phone sign-in (`src/lib/firebase.ts`) |
| `/trees` | `src/pages/TreesPage.tsx` | `NewTreeDialog`, `ConfirmDialog`, `useTrees`, `useDeleteTree` |
| `/trees/:treeId` | `src/pages/TreeEditorPage.tsx` | tabs: `LinksPanel` (dnd-kit reorder), `AppearancePanel`, `AnalyticsPanel`; `PhonePreview` on the side; `ShareDialog` (QR) |
| `/profile` | `src/pages/ProfilePage.tsx` | `useMe`, `useUpdateMe`, `ImageUploadButton` |

Routing: `src/App.tsx` (login, editor and profile are lazy). Guard: `src/auth/RequireAuth.tsx`; session: `src/auth/AuthProvider.tsx` (Firebase `onAuthStateChanged` then `POST /me/sync`). Layout: `src/components/AppLayout.tsx`. Providers: `src/main.tsx`. MUI theme: `src/theme.ts`, built from the design config in `src/design/options.ts` (`SHIPPED` in production; `globalStyles.ts` adds the motion CSS). Under `npm run dev`, Alt+D opens the design lab (`src/design/DesignLab.tsx`) to try other fonts, colours and motion. Logo: `src/components/LogoMark.tsx`; source artwork in `docs/brand/`, from which `public/favicon.*`, `logo192/512.png` and `og.png` are made.

## Data flow

```
component → hook in lib/queries.ts → api.* in lib/api.ts → axios (token per request, 1 retry on 401) → API envelope unwrapped
```

- `src/lib/api.ts`: one function per endpoint, `ApiError`, `errorMessage()`.
- `src/lib/queries.ts`: `queryKeys`, query hooks (`useMe`, `useTrees`, `useTree`, `useLinks`, `useAnalytics`), mutations (`useUpdateMe`, `useCreateTree`, `useUpdateTree`, `useDeleteTree`, `useLinkMutations`; link edits are optimistic).
- `src/lib/types.ts`: mirrors the API types. `src/lib/schedule.ts`: `isLive` (same rule as the API, used by `PhonePreview` and the link rows), status chip logic (no "Live until" for a switched-off link), `datetime-local` ⇄ UTC conversion, `scheduleEdit` (the dialog sends only edited fields, so untouched seconds survive), `useNow()`. `src/lib/validation.ts`, `socials.ts`: client-side copies of the API's rules; `socials.ts` also builds the public page's social `href`s (`socialHref`).
- `src/lib/analytics.ts`: labels for the analytics breakdown keys (`direct`, `other`, `unknown`, device types, country names via `Intl.DisplayNames`), used by `AnalyticsPanel` (stat cards incl. unique visitors, activity chart, "Where visitors come from" breakdowns, clicks per link).
- `src/lib/config.ts`: the only reader of `VITE_*` env vars.

## Public pages (`server/`)

| File | Role |
|---|---|
| `entry.ts` | bundle entry for `dist-server/entry.mjs` |
| `handler.tsx` | `Request → Response`: routing, cache headers, user page, 404, 503 |
| `api.ts` | `getPublicTree`, `getSitemapPages` (calls the API) |
| `Document.tsx` | HTML head, meta, JSON-LD, `scriptJson()` |
| `LandingPage.tsx`, `site.ts`, `site.css` | landing page and product facts/FAQ/limits |
| `textFiles.ts` | `robotsTxt`, `sitemapXml`, `llmsTxt` |
| `src/public/PublicPage.tsx`, `page.css`, `SocialIcon.tsx` | the page itself, also used as the dashboard's phone preview |
| `src/public/routes.ts` | `DASHBOARD_ROUTES`: first path segments owned by the SPA |
| `netlify/functions/public.mjs`, `netlify.toml`, `vite-public-pages.ts` | hosting glue (Netlify, vite dev/preview) |

## Where things live

| I want to… | Go to |
|---|---|
| Call a new endpoint | `lib/api.ts` + `lib/types.ts` + a hook in `lib/queries.ts` |
| Add a dashboard page | `src/pages/`, route in `App.tsx`; **if the first segment is new**: also `src/public/routes.ts`, `netlify.toml`, `netlify/functions/public.mjs`, the API's `RESERVED_TREE_NAMES`. `server/routes.test.ts` fails if they disagree (it also checks the dashboard's security headers block in `netlify.toml`) |
| Add a theme, font or button style | `src/theme/presets.json` (ids must match `../linktre/src/module/tree/tree.constants.ts`), `lib/types.ts`; `presets.ts` resolves it |
| Add a social network | `SOCIAL_KEYS` in `lib/types.ts`, `lib/socials.ts` (label, `normaliseSocial`, validation, `socialHref` for non-URL values such as `mailto:` and `wa.me`), `public/SocialIcon.tsx`, API constants and `SocialsDto` |
| Change when a link is shown (schedule) | `lib/schedule.ts` `isLive` **and** `../linktre/src/module/link/link.schedule.ts`; the schedule UI is `ScheduleDialog`/`ScheduleChip` in `components/LinksPanel.tsx` |
| Change what can be embedded (YouTube, Spotify, SoundCloud) | `lib/embed.ts` (`parseEmbed` mirrors the API's `link.embed.ts` for the form's validation and preview; `embedProviderOf` is the allowlist of iframe URLs the public page will render; `embedHeight`), `LinksPanel` ("Add embed", `EmbedPreview`), `PublicPage`'s `EmbedRow`; **and** `../linktre/src/module/link/link.embed.ts`. An embed renders a sandboxed lazy iframe from the API's `embedUrl` only, plus a fallback link through `/r/`; a new provider also needs its origin in `frame-src` (`SECURITY_HEADERS` in `server/handler.tsx`), or browsers block the player |
| Change what a visitor sees | `src/public/PublicPage.tsx` + `page.css` (preview updates too). Rows render by link `type`: `link` buttons (`.lp-featured` when featured), `header` (`.lp-header`, an `h2`), `divider` (`.lp-divider`), `embed` (`.lp-embed`: iframe + fallback link) |
| Add or change a link type (header, divider) or the featured toggle | `lib/types.ts` `LinkType`, `components/LinksPanel.tsx` (add buttons, `LinkForm` `withUrl`, row controls), `PublicPage.tsx`, `server/api.ts`; API rules in `../linktre/src/module/link/link.service.ts` |
| Change SEO, share cards, structured data | `server/Document.tsx`, `server/handler.tsx` |
| Change landing copy, limits, FAQ | `server/site.ts`, `server/LandingPage.tsx` |
| Upload an image | `lib/firebase.ts` `uploadImage()`, `components/ImageUploadButton.tsx` |
| Change analytics in the dashboard or what the page's view counter sends | `components/AnalyticsPanel.tsx`, `lib/analytics.ts`, `lib/types.ts` `TreeAnalytics`; the counter script is in `server/handler.tsx` `treeDocument`; parsing and de-duplication are in `../linktre/src/module/analytics/visit.ts` |
| Change what a link button does on the public page | link `href` is `API/r/:treeId/:linkId` (counts the click); never the raw URL |

## Tests

| Test | Covers |
|---|---|
| `src/lib/*.test.ts`, `src/theme/presets.test.ts` | validation, socials, schedule, analytics labels, theme resolution |
| `server/handler.test.ts`, `server/routes.test.ts` | public page rendering/caching; route lists agree |
| `e2e/*.spec.ts` (Playwright) | auth, trees, links, appearance, profile, public page, mobile; helpers in `e2e/helpers.ts` |

Test hooks to keep: `data-testid="link-row"`, `"tree-card"`, `"link-stat"` (analytics rows), `"breakdown-row"` (inside the `region`s named `Top referrers`, `Devices`, `Countries`; Countries is only rendered once a real country code appears), `aria-label="Page preview"`, `Reorder <title>` handles (`Reorder divider` for dividers), the `Featured` toggle (`aria-pressed`).

## Keeping this map true

If you add, move or delete a page, hook, route or `server/` file listed above, update this file in the same change.
