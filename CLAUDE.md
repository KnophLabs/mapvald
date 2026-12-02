# CLAUDE.md — Mapvald

Guidance for Claude Code and other AI agents working in this repository.

This file is deliberately **short**. It points at the real sources rather than
duplicating them, because a second copy of the standards is a second thing to
keep in sync — and the copy always loses.

| What                        | Where                                                                                                      |
| --------------------------- | ---------------------------------------------------------------------------------------------------------- |
| Coding standards            | [`.github/copilot-instructions.md`](.github/copilot-instructions.md)                                       |
| Detailed style guidelines   | [`.github/instructions/AI_Guidelines.instructions.md`](.github/instructions/AI_Guidelines.instructions.md) |
| **All project docs**        | [`wiki/`](wiki/) — auto-published to the GitHub Wiki                                                       |
| Routing conventions         | [`src/routes/README.md`](src/routes/README.md)                                                             |
| Review rules for CodeRabbit | [`.coderabbit.yaml`](.coderabbit.yaml)                                                                     |

---

## What Mapvald is

A **georeferenced-PDF map viewer for the field**, free and open source (MIT).
Upload a GeoPDF or GPX track, and it is parsed in the browser, tiled, stored in
IndexedDB, and overlaid on a Leaflet map with live GPS. Maps can be stacked, and
a walk can be recorded and exported as GPX.

React 19 + TanStack Start (SSR) + Vite 7 + Tailwind v4 on **Cloudflare Workers**.

## The architecture — read this before adding anything that talks to a server

- **There is no backend.** The Cloudflare Worker renders SSR and serves assets.
  It holds no secrets, stores nothing and runs no business logic.
- **No accounts, no sign-in, no payments.** Everything the user creates lives in
  their own browser (IndexedDB via `src/lib/mapStore.ts`).
- **Nothing leaves the device** except OpenStreetMap base-tile requests and, only
  after the visitor accepts, Google Analytics.

Adding a server, a database or an account system is an architecture change, not
a feature. Raise it before writing it. Full detail:
[`wiki/Architecture.md`](wiki/Architecture.md).

## Documentation lives in the wiki

**All project documentation lives in [`wiki/`](wiki/)**, auto-published to the
GitHub Wiki by `.github/workflows/publish-wiki.yml`. **There is no `docs/`
folder.** Edit the markdown in `wiki/`, never the Wiki UI — the sync mirrors the
folder and overwrites UI edits.

**Start here to get oriented.** When you pick up a task, skim the `wiki/` page(s)
covering the area you're touching and follow their cross-links. Treat it as a
**starting point, not ground truth** — it can lag the code. Verify names, paths
and behaviour against the source, and fix the page as part of your change when
you find it stale.

**When you add or change a feature, update the wiki in the same change:**

1. **Find** the page(s) relevant to what you changed.
2. **Update** them — clear explanations, code examples, and screenshots where
   they help (images in `wiki/images/`, referenced as `images/<file>.png`).
3. **Create** `wiki/<Page-Name>.md` if no page covers the feature yet, and link
   it from `wiki/_Sidebar.md` and, if relevant, `wiki/Home.md`.

Pages are split into a **User Guide** and a **Developer Guide** — put content
under the audience it serves. Every code fence needs a language (MD040 is
enforced). See [`wiki/Wiki-Publishing.md`](wiki/Wiki-Publishing.md).

Key developer pages:

- [Developer Setup](wiki/Developer-Setup.md) — local env, ports, commands
- [Architecture](wiki/Architecture.md) — stack and data flow
- [Map Storage](wiki/Map-Storage.md) — IndexedDB and tiles
- [Testing](wiki/Testing.md) — component and e2e tiers
- [CI and Releases](wiki/CI-and-Releases.md) — workflows and the release train
- [Contributing](wiki/Contributing.md) — how to send a change

## Non-negotiables (summary)

The authoritative list is
[`.github/copilot-instructions.md`](.github/copilot-instructions.md). In brief:

- No `any`. Arrow functions only. Explicit return types; components return
  `ReactElement`.
- `undefined` over `null` in app state.
- Enums over string unions; cross-cutting enums in `src/types/`.
- Block comments only, explaining **why**.
- Stable `id` on containers and inputs; `data-testid` for test targets.
- `t()` keys in **both** `src/locales/en.json` and `nb.json`.
- Dark-mode-safe styling; skeletons that mirror the real layout.
- `logger` from `@/lib/logger`, never a raw console call.
- Never hand-edit `src/routeTree.gen.ts` or `src/components/ui/`.
- A co-located test for every component you create or edit.

## Definition of Done (every change)

1. **Tests** created/updated and passing (`npm run test:component`, and the
   relevant `npm run test:e2e` specs when a flow changed).
2. `npm run lint` and `npm run typecheck` pass.
3. `npm run prettier` — a large `git status` afterwards is benign `autocrlf`
   line-ending churn on Windows, not a real diff.
4. `npm run validate:translations` if locales changed.
5. `npm run lint:md` if markdown changed.
6. **The matching `wiki/` page updated.** Behaviour changed and wiki stale means
   **not done**.

## Commits

`.husky/commit-msg` enforces `<type>[(scope)][!]: <description>`. Types: `feat`,
`fix`, `chore`, `docs`, `style`, `refactor`, `perf`, `test`, `build`, `ci`,
`revert`. The scope is optional. **Inside Knoph Labs, use the Jira key as the
scope** (`feat(MAP-27): …`) and name branches `<type>/MAP-<n>-<kebab-summary>`;
outside contributors can use any short scope or none.

**Commit and push only when explicitly asked.**

## Gotchas that cost time

- **`process.env` binds at request time on Workers** — module-scope reads are
  `undefined`.
- **`src/lib/geoPdfParser.ts` is browser-only** — `pdfjs-dist` is lazy-loaded and
  must never be imported at module scope from SSR-reachable code.
- **The `StoredMap` shape in IndexedDB is a compatibility contract.** Users keep
  their maps across deploys; a breaking change to it needs a migration in
  `mapStore.ts`, not just a type edit.
- **Node 24 / npm 11.** Node 22 breaks `npm ci`.

## Project skills

`.claude/skills/` holds shared workflow skills. `refactor-frontend` and
`fix-pipeline-error` are generally useful. `open-ticket`, `execute-jira-task` and
`review-pr-comment` drive Knoph Labs' internal Jira workflow; they need access to
that Jira and are optional for outside contributors.
