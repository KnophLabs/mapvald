# Routing and Data Access

## File-based routing

TanStack Start routes every `.tsx` file in `src/routes/`. Do **not** create
`src/pages/`, `app/layout.tsx`, or other Next.js / Remix conventions.

| File                     | URL                                                   |
| ------------------------ | ----------------------------------------------------- |
| `index.tsx`              | `/`                                                   |
| `about.tsx`              | `/about`                                              |
| `users/index.tsx`        | `/users`                                              |
| `users/$id.tsx`          | `/users/:id` (dynamic — bare dollar, no curly braces) |
| `posts/{-$category}.tsx` | `/posts/:category?` (optional segment)                |
| `files/$.tsx`            | splat route — read the value via `_splat`, never `*`  |
| `_layout.tsx`            | layout route (renders children via an `Outlet`)       |
| `__root.tsx`             | app shell — wraps every page; preserve the `Outlet`   |

`src/routeTree.gen.ts` is generated. Never edit it.

The canonical short version lives in
[`src/routes/README.md`](https://github.com/KnophLabs/mapvald/blob/development/src/routes/README.md).

## Current routes

| Route              | Purpose                                                |
| ------------------ | ------------------------------------------------------ |
| `index.tsx`        | Landing page                                           |
| `app.tsx`          | The map itself — overlays, GPS, track recording        |
| `dashboard.tsx`    | The map library — import, rename, activate, delete     |
| `settings.tsx`     | Theme, language, and About (with a link to the source) |
| `how-it-works.tsx` | Explainer                                              |
| `terms.tsx`        | Terms of use                                           |
| `privacy.tsx`      | Privacy policy                                         |

`/app`, `/dashboard` and `/settings` are `noindex` — see [[SEO and Social]].

## There is no data layer

**Mapvald has no backend.** There are no `createServerFn` handlers, no
`.server.ts` modules, no API routes and no database client under `src/`. All
data lives in the browser:

- **Maps** — IndexedDB through `src/lib/mapStore.ts`. See [[Map Storage]].
- **Preferences** — theme and consent in localStorage, locale in a cookie, map
  opacity and visibility persisted by `useMapPreferences`.

```ts
/* Everything is a local read or write */
const maps = await listMaps();
await setActiveMapId(maps[0].id);
```

> Some older text under `.github/` may still describe a server-function or
> Supabase layer. That no longer exists. Introducing a backend would be an
> architecture change worth discussing first — see [[Architecture]].

## The root shell

`src/routes/__root.tsx` wraps every page and mounts the cross-cutting pieces:
the query client, the confirm-dialog provider, the toaster, and — client-only —
the analytics gate, the consent banner and the PWA install prompt. It also
registers the service worker in production. It also carries the pre-paint theme script — see [[Theming]].

## The app shell and its menu tray

`src/components/AppShell/` wraps the app routes (`/app`, `/dashboard`,
`/settings`). It is a folder with a barrel; only `AppShell` is public, because it
owns the open/close state tying the header to the tray.

```text
AppShell/
  AppShell.tsx            the frame, and the tray's open state
  AppShell.constants.ts   the reference links the tray carries
  components/
    AppHeader.tsx         wordmark + Menu button
    AppMenuTray.tsx       the Sheet: nav, preferences, about links, imprint
    TrayNavRow.tsx        one row shape for every actionable line
    TraySection.tsx       an eyebrowed, hairline-separated group
```

**The tray is the only navigation, at every width.** It used to be phone-only,
with three inline links in the bar from `md` up. That meant two navigation models
to keep in step, and the map page — which is height-constrained and never
scrolls — had no room for the wide one anyway. Collapsing to one model also gave
the preferences and the imprint somewhere to live on an app screen, which has no
footer of its own.

So the header is a wordmark and one Menu button, and everything else — the
routes, theme, language, the reference links (How it works, Terms, Privacy),
cookie settings and the `Colophon` imprint — is inside the tray.

Two things that look incidental and are not:

- **The tray is client-only.** It reads the stored theme and the stored locale,
  neither of which SSR can see. It is closed on first paint
  anyway, so there is nothing to lose by deferring it.
- **The imprint in the tray is load-bearing.** The installed PWA redirects `/`
  straight to the map, so its users never reach the site footer — the tray is the
  sole route to Terms and Privacy, which have to stay reachable from the
  installed app.

## The map page

`src/routes/app.tsx` is the route definition and nothing else — the page lives in
`src/components/MapPage/`, split by what each part owns:

```text
MapPage/
  MapPage.tsx             the composition
  MapPage.types.ts
  components/             MapActionRail, MapInfoStack, MapOpacityPanel,
                          OverlayPickerDialog
  hooks/
    useActiveMap.ts       what is on screen, and every object URL's lifetime
    useMapPreferences.ts  opacity + visibility, persisted
    useTrackRecording.ts  GPX capture and export
```

The three hooks barely interact, which was impossible to see while they were
interleaved in one 700-line route. One is worth knowing about before touching
the page:

- **`useActiveMap` owns object-URL lifetime.** Every map with a single blob gets
  one, and each is revoked exactly once — on replacement, on removal, on unmount.
  A leak pins the whole decoded image in memory, which on a phone holding a 50 MB
  chart is the difference between working and being killed by the OS. The
  unmount cleanup reads the overlay set through a ref on purpose: a `[]`
  dependency closes over the initial empty array and leaks everything added
  after mount.

## SSR and the Worker

- `src/server.ts` — SSR entry.
- `src/start.ts` — registers the global `errorMiddleware`. Errors carrying a
  `statusCode` pass through to the framework; anything else is logged and
  rendered as a 500 page.
- **`process.env` binds at request time on Cloudflare Workers.** Reading it at
  module scope yields `undefined` — always read inside a handler.

## Pending states

The router shows `PageSkeleton` after 150 ms of pending navigation and keeps it
on screen for at least 300 ms, so it does not flash on fast transitions. New
routes should have a skeleton that mirrors their real layout.

## See also

- [[Architecture]] · [[Map Storage]] · [[Theming]]
