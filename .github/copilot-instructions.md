# Copilot Cloud Agent Instructions — Mapvald

## What is Mapvald?

Mapvald is a free, open-source (MIT) **georeferenced PDF map viewer** (Leaflet + react-leaflet) with local-only map storage (IndexedDB via `idb-keyval`). There is no backend, no account and no payment. Built with **React 19 + TypeScript + TanStack Start (SSR) + Vite 7 + Tailwind v4**, deployed as a Cloudflare Worker.

---

## Essential Commands

```bash
npm run lint            # ESLint
npm run lint:fix        # Auto-fix
npm run typecheck       # tsc -p tsconfig.app.json --noEmit
npm run build           # lint + typecheck + vite build (gated)
npm run dev             # vite dev (no gating)
npm run format          # Prettier write

npm run test:component                      # Vitest (jsdom) — *.test.{ts,tsx} in src/ and tests/
npm run test:component -- <PATH>            # Run one file
npm run test:name -- "<substring>"          # Run by test name
npm run test:e2e                            # Playwright e2e
npm run test:e2e:ui                         # Playwright UI mode (sets DNS ipv4 hint on Windows)
```

**Always run these three after making changes:**

1. The relevant test (`npm run test:component -- <path>`) — must pass
2. `npm run lint`
3. `npm run typecheck`

---

## Repository Structure

```text
src/
├── start.ts                       # createStart() — registers global middleware
├── server.ts                      # SSR entry (wraps @tanstack/react-start/server-entry)
├── router.tsx                     # createRouter() with QueryClient context
├── routeTree.gen.ts               # AUTO-GENERATED — never edit
├── routes/                        # File-based routing (TanStack Start, see routes/README.md)
│   ├── __root.tsx                 # Root shell + ConfirmProvider + Toaster
│   └── *.tsx                      # Page routes
├── components/
│   ├── ui/                        # shadcn/ui primitives — DO NOT modify by hand
│   └── *.tsx                      # Feature components
├── hooks/                         # Custom hooks
├── lib/
│   ├── i18n.ts                    # i18next setup (en + nb)
│   ├── logger.ts                  # Centralized logger — never console.* directly
│   ├── geoPdfParser.ts            # BROWSER-ONLY (pdfjs-dist lazy-loaded)
│   └── mapStore.ts                # Local map storage (idb-keyval)
├── locales/                       # en.json + nb.json (flat, single "translation" namespace)
└── types/                         # Shared domain types

wiki/                              # Documentation, auto-published to the GitHub Wiki
```

---

## Coding Standards (Non-Negotiable)

### TypeScript

- **No `any` type** — define explicit types
- **Always use arrow functions** — no `function` declarations
- **Always define explicit return types** on exported functions and components
- **Use `undefined` not `null`** in app state — `useState<T | undefined>(undefined)`. Exception: browser and library APIs that return `null` — convert at the boundary.
- **Optional properties in interfaces use `?`** — `size?: ComponentSize`, not `size: ComponentSize | undefined`

### Comments

Use block comments only — `/* */` not `//`. Focus on **why**, not what.

### Component IDs

Every component wrapper, important container, and input gets a stable `id` (PascalCase for containers, kebab-case for individual controls):

```tsx
<div id="DashboardPage">
  <Card id="UploadCard">
    <Button id="upload-trigger-button">Upload</Button>
  </Card>
</div>
```

Use `data-testid` for assertion targets in tests.

### Naming Conventions

- **Variables & functions**: `camelCase`
- **Components, types, enums**: `PascalCase`
- **Files**: match the feature/component name
  - `MainMapView.tsx`
  - `MainMapView.utils.ts`
  - `MainMapView.types.ts`
  - `MainMapView.test.tsx`

### Enums Over String Unions

Prefer enums for closed sets of literals. Centralize cross-cutting enums in `src/types/` and import from there. See `src/types/Theme.types.ts` for an example.

---

## TanStack Start specifics

- **Routing is file-based** under `src/routes/`. See `src/routes/README.md` for conventions (`__root.tsx`, `_layout.tsx`, `$id`, `$.tsx`, `{-$param}`). `routeTree.gen.ts` is auto-generated.
- **There is NO backend.** No `createServerFn` handlers, no `.server.ts` modules, no database client. The Cloudflare Worker renders SSR, serves assets and holds no secrets.
- **All user data lives in the browser** — IndexedDB via `src/lib/mapStore.ts`. Adding a server or an account system is an architecture change: raise it before writing it.
- **`process.env` reads must be inside handlers** on Cloudflare Workers — module-scope reads resolve to `undefined`.
- If you ever add a `.server.ts` module, note the Next.js `server-only` package is **blocked by ESLint** — use the suffix instead.

---

## Component Testing

Component tests live as `*.test.{ts,tsx}` next to the code they cover. Uses Vitest with jsdom; global mocks in `tests/setup-ui.ts` cover `matchMedia`, `ResizeObserver`, `IntersectionObserver`, and `react-i18next`.

```typescript
import { render, screen } from "@testing-library/react";
import { describe, it, expect } from "vitest";
import MyComponent from "./MyComponent";

describe("MyComponent", () => {
  it("renders", () => {
    render(<MyComponent />);
    expect(screen.getByRole("button")).toBeInTheDocument();
  });
});
```

---

## E2E Testing

- **E2E** — `tests/e2e/`, Playwright Chromium. The webserver auto-starts via `npm run dev` per `playwright.config.ts`. No database is needed: each test gets a fresh browser context with empty IndexedDB.

E2E runs in CI once a PR is marked ready for review.

---

## CI Pipeline

`.github/workflows/ci-pull.yml` runs on pull requests to `main`, `release/**` and `production` (never on push):

1. **Tier 1 — Static Analysis**: translations → lint → typecheck → build
2. **Tier 2 — Component Tests**: Vitest
3. **Tier 3 — E2E Tests**: Playwright

**Nothing runs while the PR is a draft** — not even tier 1. Marking it _Ready for
review_ starts CI. Run the suites locally while drafting; CodeRabbit still
reviews drafts.

`ci-gate` is the single required check; passes when all non-skipped tiers pass.

---

## Commit message format

Enforced by `.husky/commit-msg`:

```text
<type>[(scope)][!]: <description>
```

The scope is optional. Knoph Labs uses its Jira key there (`feat(MAP-27): …`); contributors can use any short scope or none. Types: `feat`, `fix`, `chore`, `docs`, `style`, `refactor`, `perf`, `test`, `build`, `ci`, `revert`. Use `!` before `:` for breaking changes. Merge / Revert commits are exempt.

---

## Environment variables

None are required. All are build-time `VITE_*` values; never put secrets behind that prefix (they ship to the browser).

- `VITE_GA_MEASUREMENT_ID` — GA4 id. Optional; unset makes the whole analytics + consent surface inert, including the privacy policy's analytics sections.
- `VITE_MAX_UPLOAD_MB` — overrides the hard upload ceiling.
- `VITE_ENABLE_CONSOLE_LOGS` — `true` keeps debug/info logging in production builds.

---

## Known Gotchas

- **Never edit `src/routeTree.gen.ts`** — it is auto-generated.
- **`npm run build` gates on lint + typecheck** — if either fails, no production build.
- **PDF parsing (`src/lib/geoPdfParser.ts`) is browser-only** — `pdfjs-dist` is lazy-loaded; never import at module scope from SSR-reachable code.
- **Cloudflare Workers env vars bind at request time** — read `process.env` inside handler bodies, not at module scope.
- **The pre-commit hook runs `lint-staged` (Prettier check) → `lint` → `typecheck`** — keep them all green to commit.

---

## Documentation

All project documentation lives in **[`wiki/`](../wiki/)**, auto-published to the
GitHub Wiki by `.github/workflows/publish-wiki.yml`. There is no `docs/` folder.

**When you add or change a feature, update the matching `wiki/` page in the same
change** — behaviour changed and wiki stale means the change is not done. Create
`wiki/<Page-Name>.md` and link it from `wiki/_Sidebar.md` (and `wiki/Home.md`)
when no page covers the feature yet. See `wiki/Wiki-Publishing.md`.
