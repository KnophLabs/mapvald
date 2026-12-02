---
name: refactor-frontend
description: Plan-first workflow for reimplementing an existing Mapvald route or feature component from a new design (a redesign from a cloud/UX design tool, a UX spec, screenshots). Enforces plan-and-approve, component/hook/util/type extraction into the repo's folder+barrel shape, DRY reuse of shadcn primitives and shared components, i18n parity across en/nb, dark-mode and skeleton coverage, treating the stored-map shape in mapStore/GeoPdf.types as a compatibility contract, and Playwright verification across light/dark and phone/tablet/desktop, finishing with component and e2e coverage. Use when the user says "refactor this page", "implement this new design", or hands over design info for an existing route.
metadata:
  author: Marcus Knoph
  organization: Knoph Labs
  created: 2026-08-24
---

# Refactor a Mapvald Front-End Route from a New Design

Use this when the user hands over a **new design for an existing route or
feature** (a redesign from a cloud design tool, a UX spec, screenshots) and wants
the current implementation replaced with it. The user supplies the design detail;
**this skill is how you plan, build, and verify** that change to Mapvald
standards.

For aesthetic direction — typography, spacing rhythm, colour, making the result
feel intentional rather than templated — lean on the **`frontend-design`** skill
alongside this one. This skill governs the _process and standards_; that one
helps with the _visual judgement_ when the handed-over design leaves gaps.

**Stay on the current branch** — do not create or check out a new branch.
**Derive the tracking ticket from the current branch name** — a branch
`feat/MAP-22-social-share-and-seo` means the ticket is **MAP-22** — and use that
ticket as the commit scope (`feat(MAP-22): …` for new design work,
`fix(MAP-22): …` only for real bug fixes, `refactor(MAP-22): …` for a pure
restructure). `.husky/commit-msg` enforces `<type>[(scope)][!]: <description>`
with an optional scope; if the branch name carries no `MAP-NNN` key, ask the
user which ticket (or scope, or none) to use.
**Commit and push only on an explicit instruction from the user.**

## 0. Confirm the design is complete before planning

Every design Mapvald ships needs three things as a **standard**:

- **Skeleton loading** state that mirrors the real layout
- **Light and dark** theme
- **Phone and desktop** (responsive) treatment

Mapvald is a **field app** — most real use is one-handed on a phone, outdoors,
often offline. Treat the phone layout as the primary target, not the fallback.

Check the handed-over design covers all three. **If any is missing, stop and ask
the user** how to proceed — should they update the design and re-send, or should
we implement the missing part ourselves from what we have? Don't silently invent
a skeleton or a dark theme the design didn't specify.

## 1. Plan first — get approval before editing

**Never start editing before the user approves a plan.** Read the existing code
for the route, understand what it does today, and map it against the new design.
Then present a plan and wait for approval. The plan should cover:

- The existing files/components involved and what changes. Routes live in
  `src/routes/` (file-based, TanStack Start) — see
  [`wiki/Routing-and-Data-Access.md`](../../../wiki/Routing-and-Data-Access.md)
  and [`src/routes/README.md`](../../../src/routes/README.md).
- The **component breakdown** — which pieces get extracted into their own files
  and subfolders (see §2), so the parent stays small.
- Which **shared components and shadcn primitives** already exist and will be
  reused (see §5).
- Any **data** the page needs and where it comes from (see §3).
- The three required states (skeleton, light/dark, responsive) and how each is
  built.
- A **testing todo list** — every new component, state, and interaction that must
  be verified when done (see §7/§8), so nothing is forgotten.

Investigate the code and `wiki/` to answer your own questions first; only ask the
user where a genuine fork changes the work.

## 2. Coding guidelines — extract aggressively, keep files small

Follow the repo [Coding Standards](../../../wiki/Coding-Standards.md) — no `any`,
arrow functions only, explicit return types, components return `ReactElement`
imported from `react`, enums from `src/types/`, block comments explaining
**why**, `undefined` over `null` in app state (convert a browser/library `null`
at the call site), `logger` from
`@/lib/logger` and never a raw console call. On top of that, this refactor's core
rule is **decomposition**:

- **One component per file.** If a parent file produces more than one JSX
  component, the non-main ones move to their own files and are imported back.
- **Complex logic → `*.utils.ts`.** Non-trivial calculation/mapping moves out and
  is imported.
- **Types & interfaces → `*.types.ts`** belonging to the right component.
- **Stateful logic → a hook.** Feature-local hooks go in the feature's `hooks/`
  subfolder; cross-cutting ones in `src/hooks/`.

A feature that grows past a handful of files becomes a **folder with a barrel**,
matching `src/components/MainMapView/` and `src/components/UploadMapDialog/`:

```text
src/components/<Feature>/
  <Feature>.tsx          the parent
  <Feature>.types.ts
  <Feature>.test.tsx
  components/            child components, each with its co-located test
  hooks/
  utils/
  index.ts               barrel — exports the PUBLIC API only
```

The barrel re-exports what the rest of the app may import; internal building
blocks stay unexported. Update every import site to go through it
(`@/components/<Feature>`). Extract for real cohesion — don't fragment into so
many one-line files that the page becomes hard to follow; the goal is small,
readable files, not maximal file count.

**Every new user-facing string is an i18n `t()` key present in BOTH
`src/locales/en.json` and `src/locales/nb.json`** — `npm run validate:translations`
is the gate, and a key added to only one locale fails it. Give every wrapper,
card, dialog container and important input a stable `id` (**PascalCase** for
containers, **kebab-case** for controls), and `data-testid` on the elements the
tests will assert against.

## 3. Data — the wiki first, then the stored-data source

Mapvald is **local-only**: there is no backend, no database, no accounts and no
server-function layer — no `createServerFn`, no `.server.ts`. User maps live only
in the browser's IndexedDB.

When the new design needs data:

1. **Read the wiki first** —
   [`Routing-and-Data-Access.md`](../../../wiki/Routing-and-Data-Access.md) and
   [`Map-Storage.md`](../../../wiki/Map-Storage.md). It is the fast index, but it
   can lag — verify anything load-bearing against the source.
2. **The source of truth for stored data is `src/lib/mapStore.ts` and
   `src/types/GeoPdf.types.ts`.** Read them for the real shape and access
   functions rather than inferring from a component.

The `StoredMap` shape is a **compatibility contract**: users keep their maps
across deploys, so a redesign that needs a new or changed field must still read
maps written by the previous version. If the design needs data that does not
exist yet, say so in the plan — a stored-data change is its own decision, not
something to slip into a UI refactor. Anything that would need a server or an
account is an architecture change; raise it rather than building it.

## 4. Dark mode & skeletons — no white islands

Every new component ships **dark-mode safe** and with a **skeleton that mirrors
the real layout**, not a bare spinner. Drive all colour from theme tokens
(`bg-background`, `text-foreground`, `text-muted-foreground`, `border`,
`bg-primary/10`) — never hardcoded `white`, `#fff` or a fixed pale HSL, which
become white islands in dark mode.

Reuse the existing skeleton surface in `src/components/skeletons/` and the
shadcn `Skeleton` primitive rather than hand-rolling a light-only gradient. The
router already shows `PageSkeleton` after 150 ms of pending navigation and holds
it for at least 300 ms, so a redesigned route needs its skeleton to match the new
layout or the transition flashes the wrong shape.

## 5. DRY — reuse the shared design system

Before building a piece, **check whether a shared component already exists** and
use it. `src/components/ui/` is shadcn/ui output — **never hand-edit it**, but do
import from it. Above that sit the shared feature components (`ResponsiveDialog`,
`ConfirmDialog`, `PageSkeleton`, `MapChip`, `LegendDivider`…) that keep the
design system consistent.

A refactor makes much net-new, but the small standard pieces — buttons, inputs,
dialogs, validation messages, badges — almost always have a canonical component.
Search the codebase and `wiki/` before writing a duplicate. User-facing feedback
goes through `sonner`'s `toast(...)`, not a bespoke banner. When in doubt, ask.

## 6. Accessibility & motion

A redesign is the moment to get accessibility right — bake it in, don't bolt it
on afterwards:

- **Keyboard** — every interactive element reachable and operable by keyboard, in
  a sensible tab order, with a **visible focus** state that works in both themes.
- **Semantics & ARIA** — real semantic elements (`button`, `nav`, headings in
  order); `aria-label` / `aria-labelledby` / roles only where semantics don't
  already carry the meaning. Icon-only controls — of which the map surface has
  many — get an accessible name. Form fields are associated with their labels and
  expose validation state.
- **Contrast** — text and essential UI meet WCAG AA in **both** themes.
  Translucent washes over the map are easy to fail here; check them. Mapvald is
  used outdoors in daylight, so thin low-contrast text is a real failure, not a
  theoretical one.
- **Touch targets** — controls that sit over the map must stay comfortably
  tappable one-handed on a phone.
- **Images/media** — meaningful images carry `alt`; decorative ones are hidden
  from assistive tech.
- **Reduced motion** — any animation you add respects `prefers-reduced-motion`
  via Tailwind's `motion-reduce:` utilities.

Verify these in the Playwright pass in §7 — tab through the page, confirm focus
visibility at each viewport, spot-check contrast in light and dark.

## 7. Verify with Playwright — every state, every size

Bring the app up (`npm run dev`, **<http://localhost:7090>**) and drive it with
Playwright to confirm the build matches the design. Verify **padding, margins,
styling, and layout** across the three viewport classes Mapvald users actually
have in the field:

- Phone (e.g. 390×844) — **the primary target**
- Tablet (e.g. 768×1024)
- Desktop (e.g. 1440×900)

Verify **each** required state in **both light and dark** at **each** size:

- The finished design
- The **skeleton loading** state

To inspect a state that is normally transient (skeleton, empty, error, offline, a
specific data branch), **temporarily hard-code the component to render that
state**, screenshot and check it, then **revert the hard-coding** so the code
returns to its real behaviour.

Two gotchas specific to this app:

- **`useIsMobile` renders desktop-first, then flips.** Wait for the flip before
  asserting a mobile layout, or clicks race the re-render.
- **The map surface needs a real map.** For anything on `app.tsx`, seed a map
  through the normal upload path rather than asserting against an empty canvas —
  a spec whose subject never renders will happily pass by absence.

Work through the **testing todo list** from §1 as you verify, so no feature or
state is missed.

## 8. Tests — component and e2e

When the implementation is done, close the loop on coverage (see
[`wiki/Testing.md`](../../../wiki/Testing.md)):

- **Every component you create or edit gets a co-located `*.test.tsx`** — that is
  a standing repo rule, not a nice-to-have. Query by accessible role or label
  first, `data-testid` second. Run `npm run test:component` and confirm green.
- **A test must be able to fail.** An assertion on a value the test itself just
  set, or a mocked callback invoked directly, proves nothing.
- **Module state leaks between cases.** Anything read at import time needs
  `vi.resetModules()` plus a fresh dynamic import per case, and spies restored in
  `afterEach`.
- **E2E** in `tests/e2e/`: run the suites tied to what you touched
  (`01-smoke`, `02-maps`, `04-shell`) and confirm they pass. A large refactor can
  make some e2e obsolete — they assert behaviour that no longer exists. **Delete
  those and write new ones** covering the new design. Page objects belong in
  `tests/e2e/helpers/page-objects/`.
- Playwright runs **`workers: 1`, `fullyParallel: false`**, with a fresh browser
  context per test — IndexedDB starts empty, so a spec that needs a map seeds
  one itself. Never introduce parallelism.
- **Stored-data changes need a compatibility test** — if `StoredMap` changed,
  prove a map in the previous shape still loads.

## 9. Definition of Done

Before calling it finished, run the repo
[Definition of Done](../../../CLAUDE.md):

1. Tests created/updated and passing (component + e2e).
2. `npm run lint` and `npm run typecheck` pass.
3. `npm run prettier` — a large `git status` afterwards is benign `autocrlf`
   line-ending churn on Windows, not a real diff.
4. `npm run validate:translations` — locales change on any redesign.
5. `npm run lint:md` if you touched markdown.
6. **Update the `wiki/` page(s)** for what you reworked — `Using-the-Map.md`,
   `Uploading-Maps.md`, `GPX-Tracks.md`, `Theming.md`, whichever covers it. Create a page if none does; **every new page must be
   linked from `wiki/_Sidebar.md`** or it is unreachable in the published wiki,
   and from `wiki/Home.md` as well only when it belongs there. Every code fence
   needs a language (MD040). A behaviour change with a stale wiki is **not
   done**.

## Boundaries

- **Plan and get approval before editing** — no silent head-first refactors.
- **Stay on the current branch**; use the **branch's own ticket** in commit
  references; don't commit or push without an explicit instruction.
- **The wiki, then `src/lib/mapStore.ts` and `src/types/GeoPdf.types.ts`, are
  the sources of truth** for data — and never break maps users already saved.
- **Never hand-edit** `src/routeTree.gen.ts` or anything in
  `src/components/ui/`.
- **No backend, server-function layer or account system** — adding one is an
  architecture change, not a refactor.
- **Ask, don't guess**, when the design is missing a required state (skeleton /
  theme / responsive) or when it's unclear whether a shared component should be
  reused.
