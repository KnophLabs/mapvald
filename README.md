# Mapvald

**Mapvald is a georeferenced-PDF map viewer for the field.** Drop in a GeoPDF (a
trail, orienteering, nautical or national-park map) or a GPX track. Mapvald reads its
geographic extent and overlays it on an interactive map with your live GPS position.

- **Local-first.** Maps are parsed and tiled in your browser, then stored in
  IndexedDB. Nothing is uploaded, and there is no account.
- **Works offline.** Once a map is on your device it opens without a signal.
- **Stack maps** on top of each other, and **record your track** as a GPX file.
- **Installable PWA**, in English and Norwegian (Bokmål).
- **Free and open source** under the [MIT License](./LICENSE).

Try it at **[mapvald.app](https://mapvald.app)**, or run your own copy.

---

## Tech stack

| Area          | Choice                                                             |
| ------------- | ------------------------------------------------------------------ |
| Framework     | [TanStack Start](https://tanstack.com/start) (React 19 SSR)        |
| Build         | Vite 7, packaged for **Cloudflare Workers**                        |
| UI            | Tailwind v4, shadcn/ui (new-york), lucide-react                    |
| Maps          | Leaflet + react-leaflet; `pdfjs-dist` + `proj4` for GeoPDF parsing |
| Local storage | IndexedDB via `idb-keyval`                                         |
| i18n          | i18next (`en`, `nb`)                                               |
| Tests         | Vitest (component) + Playwright (e2e)                              |

### Architecture in one minute

- There is **no backend**. The Cloudflare Worker renders SSR and serves static
  assets. It holds no secrets and stores nothing.
- PDFs are parsed **in the browser** (`src/lib/geoPdfParser.ts`, lazy-loaded
  `pdfjs-dist`), rendered to tiles and saved to IndexedDB (`src/lib/mapStore.ts`).
- The only network traffic is OpenStreetMap base tiles and, if configured and
  accepted by the visitor, Google Analytics.

**Full documentation lives in the [Wiki](https://github.com/KnophLabs/mapvald/wiki)**,
whose source is the [`wiki/`](./wiki) folder. Start at
[Architecture](./wiki/Architecture.md) and [Developer Setup](./wiki/Developer-Setup.md).

---

## Getting started

You need **Node 24** (bundles npm 11). The repo pins it in [`.nvmrc`](./.nvmrc).
Node 22 / npm 10 resolves the lockfile differently and `npm ci` fails.

```bash
nvm use
npm ci
npm run dev
```

The app runs at <http://localhost:7090> (override with `MAPVALD_PORT`). No database,
Docker or API keys are needed.

### Optional environment variables

All are build-time `VITE_*` values in `.env`. They ship to the browser, so never put
a secret behind that prefix.

| Variable                   | Purpose                                                             |
| -------------------------- | ------------------------------------------------------------------- |
| `VITE_GA_MEASUREMENT_ID`   | GA4 Measurement ID. Unset disables analytics and the cookie banner. |
| `VITE_MAX_UPLOAD_MB`       | Overrides the hard upload ceiling (MB).                             |
| `VITE_ENABLE_CONSOLE_LOGS` | `true` keeps `logger.debug/info` output in production builds.       |

---

## Commands

| Command                         | What it does                                        |
| ------------------------------- | --------------------------------------------------- |
| `npm run dev`                   | Dev server with HMR                                 |
| `npm run build`                 | Lint, typecheck and production build                |
| `npm run preview`               | Build, then run the Worker locally with `wrangler`  |
| `npm run deploy`                | Build and deploy to your Cloudflare account         |
| `npm run lint` / `typecheck`    | ESLint / TypeScript                                 |
| `npm run prettier`              | Format the codebase                                 |
| `npm run test:component`        | Vitest component and unit tests                     |
| `npm run test:e2e`              | Playwright end-to-end tests (starts the dev server) |
| `npm run validate:translations` | Checks `en` and `nb` have the same keys             |
| `npm run lint:md`               | Lints all markdown                                  |

## Deploying your own copy

Mapvald deploys as a single Cloudflare Worker. Log in once with
`npx wrangler login`, change `name` in [`wrangler.jsonc`](./wrangler.jsonc) if you
like, then:

```bash
npm run deploy
```

There are no runtime secrets to configure.

---

## Contributing

Contributions are welcome. Read [Contributing](./wiki/Contributing.md) and
[Coding Standards](./wiki/Coding-Standards.md) first. In short:

- Branch from the default branch and open a pull request.
- Commit messages follow `<type>[(scope)][!]: <description>`, for example
  `feat: add a scale bar` or `fix(gps): keep the marker on iOS`.
- Every change ships with tests and passes `npm run lint`, `npm run typecheck`
  and `npm run test:component`. Update the matching `wiki/` page when behaviour
  changes.

## License

[MIT](./LICENSE) © Knoph Labs AS
