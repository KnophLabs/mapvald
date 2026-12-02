# Coding Standards

The always-current sources are
[`.github/copilot-instructions.md`](https://github.com/KnophLabs/mapvald/blob/development/.github/copilot-instructions.md)
and
[`.github/instructions/AI_Guidelines.instructions.md`](https://github.com/KnophLabs/mapvald/blob/development/.github/instructions/AI_Guidelines.instructions.md).
This page summarises them and says where each rule is actually enforced. If they
disagree with this page, **they win and this page is stale** — fix it.

## TypeScript

- **Never `any`.** Use a declared type, generics, or `unknown` plus
  narrowing. Test files are held to the same bar.
- **Arrow functions only** — no `function` declarations.
- **Explicit return types** on exported functions and components. Components
  return `ReactElement` imported from `react`, not a bare `JSX.Element`.
- **`undefined` over `null`** in application state. The exception is a value
  that models an external API that really does return `null` (IndexedDB reads,
  `localStorage.getItem`, DOM APIs) — the type must say so. Convert with
  `?? undefined` at the UI site.
- **Optional interface properties use `?`**, not `| undefined`. In state and
  locals the explicit `| undefined` union is the idiom.
- **Enums over inline string unions** for closed sets. Cross-cutting enums live
  in `src/types/` — e.g. `Theme` in `Theme.types.ts`.

## Comments

Block comments only — never line comments. Explain **why**, not what.

## Components

- Every wrapper, card, dialog container and important input gets a stable `id`:
  **PascalCase** for containers, **kebab-case** for individual controls.
  `data-testid` is for test assertion targets.
- New UI must be **dark-mode safe** — drive colour from theme tokens
  (`bg-background`, `text-foreground`, `text-muted-foreground`, `border`), not
  hardcoded white or `#fff`. Dark is user-selectable, so this is now visible
  rather than theoretical: see [[Theming]].
  - Grepping the source is not enough on its own — a third-party stylesheet can
    override a correctly-tokenised rule at runtime. Check computed styles in a
    real browser when a surface looks wrong.
- Loading states get a **skeleton that mirrors the real layout**, not a bare
  spinner. See `src/components/skeletons/`.
- `src/components/ui/` is shadcn/ui output — **do not hand-edit**.
- User-facing feedback goes through the `sonner` toast helper.

## Logging

Use `logger` from `@/lib/logger`, never a raw console call. The signature is:

```ts
logger.error(message, error, context);
```

The error is the **second** argument; extra fields go in `context`. `debug` and
`info` are dev-only (or with `VITE_ENABLE_CONSOLE_LOGS=true`); `warn` and
`error` always reach the console, and `error` also passes through the
`reportError` hook where a real sink can be wired in later.

## i18n

Every user-facing string is a `t()` key present in **both** `src/locales/en.json`
and `src/locales/nb.json`. A hardcoded string is a defect; so is a key added to
only one locale. See [[Internationalization]].

## Files and naming

- `camelCase` variables and functions, `PascalCase` components/types/enums.
- Files match the feature: `MainMapView.tsx`, `MainMapView.utils.ts`,
  `MainMapView.types.ts`, `MainMapView.test.tsx`.
- Larger features group into a folder with `components/`, `hooks/`, `utils/`
  subfolders and a barrel `index.ts` — see `src/components/MainMapView/`.
- Avoid single-letter names.

## Never hand-edit

- `src/routeTree.gen.ts`
- anything in `src/components/ui/`

## Tests

Every component you create or edit carries a co-located test file. See
[[Testing]] for the tiers and what belongs in each.

## Commits

`.husky/commit-msg` enforces:

```text
<type>[(scope)][!]: <description>
```

Types: `feat`, `fix`, `chore`, `docs`, `style`, `refactor`, `perf`, `test`,
`build`, `ci`, `revert`. The scope is optional — Knoph Labs uses its Jira key
there (`feat(MAP-27): …`), contributors may use any scope or none. Use `!` before
the colon for a breaking change. Merge and Revert commits are exempt. See
[[Contributing]].

`fix/` is only for real bug fixes — new behaviour is `feat/`, tooling is
`chore/`.

## Definition of Done

A change is not done until all of this is true:

1. Tests created/updated and **passing**.
2. `npm run lint` and `npm run typecheck` pass.
3. `npm run prettier` — a large `git status` afterwards is benign `autocrlf`
   line-ending churn on Windows, not a real diff.
4. `npm run validate:translations` if locales changed.
5. `npm run lint:md` if markdown changed.
6. **The `wiki/` page covering what you changed is updated in the same change.**
   Behaviour changed and wiki stale means not done. See [[Wiki Publishing]].

## Where it is enforced

| Rule                         | Enforced by                                        |
| ---------------------------- | -------------------------------------------------- |
| Formatting                   | Prettier, `lint-staged` on commit                  |
| Fenced code language (MD040) | `markdownlint-cli2`, `lint-staged` on commit       |
| Lint and types               | `.husky/pre-commit`, CI tier 1                     |
| en/nb key parity             | `validate:translations`, pre-commit and CI         |
| Commit format                | `.husky/commit-msg`                                |
| The rest                     | Review — human and CodeRabbit (`.coderabbit.yaml`) |

## See also

- [[Contributing]] · [[Developer Setup]] · [[Testing]] · [[Wiki Publishing]]
