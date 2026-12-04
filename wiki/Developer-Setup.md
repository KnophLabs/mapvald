# Developer Setup

Mapvald has no backend, so local development is just Node and a browser — no
database, no Docker, no API keys.

## Prerequisites

- **Node 24** (bundles npm 11). Pinned via [`.nvmrc`](https://github.com/KnophLabs/mapvald/blob/main/.nvmrc) — run `nvm use`.
  **Do not use Node 22 / npm 10**: its lockfile resolution differs and `npm ci` fails.

That is all. There is nothing else to install or start.

## First run

```bash
# 1. Install dependencies (use the pinned lockfile)
npm ci

# 2. Start the dev server
npm run dev          # http://localhost:7090
```

The dev server listens on **port `7090`** (`vite.config.ts`), deliberately off
the usual ranges so it does not collide with other projects. Override it with
the `MAPVALD_PORT` environment variable. Vite also binds to your LAN address, so
you can open the printed Network URL on a phone to test GPS on a real device.

## Environment variables (all optional)

Mapvald needs **no** environment variables to run. These `VITE_*` values are
baked into the client bundle at build time; put them in a gitignored `.env` if
you want them:

```dotenv
# Google Analytics 4 measurement id. Unset = no banner, no tracking, and the
# analytics sections of the privacy policy are hidden.
VITE_GA_MEASUREMENT_ID=""

# Hard ceiling on import size, in MB, overriding the device-derived budget.
VITE_MAX_UPLOAD_MB=""

# Show logger.debug / logger.info output outside dev.
VITE_ENABLE_CONSOLE_LOGS="false"
```

Leaving `VITE_GA_MEASUREMENT_ID` unset is usually what you want locally. See
[[Privacy and Cookies]] and [[GeoPDF Parsing]].

## Command reference

```bash
npm run dev                      # Vite dev server on :7090 (no gating)
npm run build                    # lint + typecheck + vite build (gated)
npm run preview                  # build, then serve via wrangler dev

npm run lint                     # ESLint
npm run lint:fix                 # ESLint --fix
npm run lint:md                  # markdownlint
npm run typecheck                # tsc --noEmit
npm run prettier                 # format code
npm run validate:translations    # en/nb key parity

npm run test:component           # Vitest + jsdom
npm run test:component -- <PATH> # one file
npm run test:name -- "<text>"    # by test name
npm run test:coverage            # Vitest with coverage
npm run test:e2e                 # Playwright (starts the dev server itself)
npm run test:e2e:ui              # Playwright UI mode

npm run generate:sitemap         # regenerate public/sitemap.xml
npm run generate:social          # regenerate the app shot + social card
npm run generate:fixture         # regenerate tests/maps/synthetic-geopdf.pdf

npm run deploy                   # build + wrangler deploy
npm run cf-typegen               # regenerate Cloudflare types
```

See [[Testing]] for the two test tiers.

## Deploying your own copy

Mapvald deploys as a **Cloudflare Worker**, and since it holds no secrets you can
run your own copy on your own Cloudflare account:

```bash
npx wrangler login    # once, authenticates wrangler with your account
npm run deploy        # lint + typecheck + build, then wrangler deploy
```

The worker name comes from `wrangler.jsonc` (`"name": "mapvald"`) — change it if
you want a different `*.workers.dev` subdomain or already have a worker by that
name. Set any optional `VITE_*` variables in the shell or `.env` **before**
building, since they are baked in at build time. See [[CI and Releases]] for how
the canonical deployment is built.

## Git hooks

`.husky/pre-commit` runs, in order:

1. `lint-staged` — Prettier check on staged files, plus `markdownlint-cli2` on staged markdown
2. `npm run validate:translations`
3. `npm run lint`
4. `npm run typecheck`

`.husky/commit-msg` enforces `<type>[(scope)][!]: <description>`. See
[[Contributing]].

## See also

- [[Architecture]] · [[Testing]] · [[Contributing]]
