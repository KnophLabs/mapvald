# Architecture

Mapvald is a **static, local-first client app**. Everything a user does — parsing
a GeoPDF, tiling it, storing it, drawing it over a map, tracking GPS, recording a
track — happens in the browser. A Cloudflare Worker server-renders the pages and
serves the static assets, and that is the whole of the server side.

## Tech stack

| Area          | Choice                                                              |
| ------------- | ------------------------------------------------------------------- |
| Framework     | TanStack Start (React 19, SSR)                                      |
| Build         | Vite 7 + `@cloudflare/vite-plugin`, deployed as a Cloudflare Worker |
| UI            | Tailwind v4, shadcn/ui (new-york), lucide-react                     |
| Maps          | Leaflet + react-leaflet over OpenStreetMap base tiles               |
| GeoPDF        | `pdfjs-dist` (lazy-loaded, browser-only) + `proj4`                  |
| Local storage | IndexedDB via `idb-keyval`                                          |
| i18n          | i18next (`en`, `nb`)                                                |
| Tests         | Vitest (component) + Playwright (e2e)                               |

## No backend, no accounts

This is the most important thing to understand about Mapvald, and it is
deliberately simple:

- **The Cloudflare Worker renders SSR and serves static assets. It holds no
  secrets, stores nothing and runs no business logic.**
- **There is no database, no API, no auth and no user account.** There is
  nothing to sign in to.
- **A user's maps never leave their device.** Importing a PDF does not upload
  it — it is parsed, rendered and stored in the browser.

```text
Browser ──► Cloudflare Worker            (SSR render + static assets, no secrets)
   │
   ├──────► IndexedDB (on the device)    (maps, tiles, thumbnails, active map)
   ├──────► OpenStreetMap tile servers   (base map underneath the overlay)
   └──────► Google Analytics             (ONLY after the visitor presses Accept,
                                          and only if VITE_GA_MEASUREMENT_ID is set)
```

The only network traffic beyond the app itself is:

- **OpenStreetMap base tiles** (`https://{s}.tile.openstreetmap.org/...`), the
  map drawn underneath your overlay. A GeoPDF overlay renders without them.
- **Google Analytics**, strictly opt-in and consent-gated, and inert entirely
  when no measurement id is configured. See [[Privacy and Cookies]].

> **Consequence for reviewers:** a change that sends map data, files or
> location anywhere, or that introduces a server-held secret, is an
> architecture change — not a refactor — and needs discussing first.

## Where state lives

| State             | Home                                        |
| ----------------- | ------------------------------------------- |
| Imported maps     | Browser IndexedDB (`idb-keyval`)            |
| Active map id     | IndexedDB (`mapvald.activeMapId`)           |
| Theme             | `mapvald.theme` in localStorage             |
| Locale            | `mapvald.locale` cookie                     |
| Analytics consent | `mapvald.consent.analytics` in localStorage |

Local-first is the product, not an optimisation: a map that has been imported
renders with no network at all. Because there is no server copy, **clearing
browser data deletes the user's maps** — there is nowhere to restore them from.

## The map pipeline

1. **Import** (`src/lib/mapImport.ts`, `src/components/UploadMapDialog/`) — the
   user picks a `.pdf` or `.gpx`. An upload budget (`src/lib/uploadBudget.ts`)
   sizes the work to the device's memory.
2. **Parse** — `src/lib/geoPdfParser.ts` reads the georeference with
   `pdfjs-dist` and `proj4` and derives the bounds; `src/lib/gpxParser.ts`
   handles GPX. A PDF without a georeference goes to manual alignment.
3. **Tile** — the page is rendered tile by tile into a `TileGrid`
   (`src/lib/tileGrid.ts`), each tile with bounds interpolated in Web-Mercator Y
   (`src/lib/mercator.ts`), so the memory peak is one small canvas.
4. **Store** — `src/lib/mapStore.ts` saves a `StoredMap` to IndexedDB.
5. **Render** — `src/components/MainMapView/` draws the tiles as Leaflet image
   overlays above the base map, with live GPS from `useGpsPosition`. Extra
   overlays can be stacked and a GPS track recorded and exported as GPX — both
   available to everyone.

See [[GeoPDF Parsing]] and [[Map Storage]] for the detail.

## PWA and service worker

Mapvald is installable. `public/manifest.webmanifest` plus `public/sw.js` make
the browser offer _Install_. `__root.tsx` registers the service worker **in
production only**, and in dev unregisters any left over from a previous build so
it cannot serve stale assets.

The service worker caches **same-origin static assets cache-first** (they are
content-hashed, so this is safe). Navigations, cross-origin requests and non-GET
requests are left to the network, so SSR pages are always fresh. Full offline
app-shell caching is a deliberate follow-up, not done yet.

## Request flow (SSR)

1. `src/server.ts` is the SSR entry, wrapping TanStack Start's server entry and
   normalising catastrophic SSR failures.
2. `src/start.ts` registers global request middleware — an `errorMiddleware`
   that lets framework errors carrying a `statusCode` through, and turns
   anything else into a logged 500 with a rendered error page.
3. `src/router.tsx` builds the router. **A fresh i18n instance is created per
   server render** in the request's locale (cookie or `Accept-Language`), so SSR
   emits the right language with no shared-state race; the client reuses its
   session instance. See [[Internationalization]].
4. `src/routes/__root.tsx` is the app shell.

## Key directories

```text
src/
├── start.ts            createStart() — global request middleware
├── server.ts           SSR entry
├── router.tsx          createRouter() with QueryClient + i18n context
├── routeTree.gen.ts    AUTO-GENERATED — never edit
├── routes/             file-based routes (see Routing and Data Access)
├── components/
│   ├── ui/             shadcn/ui primitives — do not hand-edit
│   ├── AppShell/       header + menu tray
│   ├── MainMapView/    the Leaflet map, its hooks and overlay logic
│   ├── MapPage/        the /app page: action rail, overlays, track recording
│   ├── LibraryPage/    the /dashboard map library
│   ├── UploadMapDialog/ import flow
│   ├── consent/ landing/ skeletons/
├── hooks/              GPS, theme, PWA install, consent
├── lib/                map storage, GeoPDF/GPX parsing, tiling, i18n, logger
├── locales/            en.json / nb.json
└── types/              shared domain types and enums
```

## Cloudflare Workers constraints

- **`process.env` binds at request time.** A module-scope read resolves to
  `undefined`. Read env inside handler bodies. (The app's own settings are
  `VITE_*` variables baked into the client bundle at build time, so this rarely
  matters in practice.)
- `wrangler.jsonc` declares `nodejs_compat` and points `main` at
  `@tanstack/react-start/server-entry`. Observability is on.
- The worker name is `mapvald`; change it in `wrangler.jsonc` to deploy your own
  copy under a different name. See [[Developer Setup]].

## Browser-only modules

`src/lib/geoPdfParser.ts` is browser-only — `pdfjs-dist` is lazy-loaded and must
never be imported at module scope from SSR-reachable code. See
[[GeoPDF Parsing]].

## See also

- [[Routing and Data Access]] · [[Map Storage]] · [[GeoPDF Parsing]] · [[Privacy and Cookies]]
