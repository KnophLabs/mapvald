---
applyTo: "**"
---

# Mapvald AI Coding Guidelines

Apply these guidelines to every change; deviations need a stated reason.

---

## TypeScript

### Arrow functions only

```typescript
/* ✅ */
const getThing = (): Thing => ...;

/* ❌ */
function getThing(): Thing { ... }
```

### Always declare return types on exported functions and components

```typescript
export const MyComponent = ({ a, b }: Props): JSX.Element => { ... };

const fetchData = async (): Promise<Data | undefined> => { ... };
```

### Never use `any`

Use interface/type aliases, generics, or `unknown` + narrowing. Every variable, parameter, and function result has an enforced type.

### Optional properties use `?`, not `| undefined` (in interfaces)

```typescript
/* ✅ */
interface Props {
  size?: ComponentSize;
  onClick?: () => void;
}

/* ❌ */
interface Props {
  size: ComponentSize | undefined;
}
```

In **state and locals** the explicit `| undefined` union is the idiom:

```typescript
const [data, setData] = useState<UserData | undefined>(undefined);
```

### `undefined` over `null` in app code

```typescript
/* ✅ */
const [data, setData] = useState<UserData | undefined>(undefined);

/* ❌ */
const [data, setData] = useState<UserData | null>(null);
```

**Exception — API boundaries**: browser and library APIs that return `null` (e.g. `localStorage.getItem`) keep their type at the call; convert to `undefined` right there (`value ?? undefined`).

### Enums over inline unions

```typescript
/* ✅ */
export enum MapSource {
  Local = "LOCAL",
  Cloud = "CLOUD",
}

/* ❌ */
type MapSource = "LOCAL" | "CLOUD";
```

Enums give better autocomplete, refactor safety, and prevent collision across types. Cross-cutting enums live in `src/types/`.

---

## File organization

Feature components are co-located with their helpers and tests:

```text
MainMapView.tsx           # Main component
MainMapView.utils.ts      # Helper functions
MainMapView.types.ts      # Shared types (if needed elsewhere)
MainMapView.test.tsx      # Component tests
```

For larger features, group into a folder with `components/`, `hooks/`, `utils/` subfolders:

```text
src/components/upload-map/
├── UploadMapDialog.tsx
├── UploadMapDialog.test.tsx
├── UploadMapDialog.types.ts
├── components/
│   ├── FilePicker.tsx
│   └── ManualAlignSheet.tsx
├── hooks/
│   └── useUploadProgress.ts
└── utils/
    └── parseFilename.ts
```

---

## Comments

- Block comments `/* */` only. No `//`.
- Comments explain **why**, not what. Skip them when the code is self-explanatory.
- No multi-paragraph docstrings; one line max.

---

## Naming

- Variables / functions: `camelCase`
- Components, types, enums: `PascalCase`
- Files: match the feature/component name
- Clear, descriptive names; avoid single-letter variables

---

## Component IDs

Every container, card, dialog wrapper, and important input gets a stable `id`:

```tsx
return (
  <div id="UploadMapDialog">
    <Card id="UploadMapDialog-source-card">
      <Button id="upload-file-picker-button">Choose file…</Button>
    </Card>
  </div>
);
```

For assertion targets in tests, use `data-testid`.

---

## TanStack Start patterns

### No server layer

Mapvald has no backend: no `createServerFn` handlers, no `.server.ts` modules, no database. All user data lives in IndexedDB (`src/lib/mapStore.ts`). Adding a server or an account system is an architecture change — raise it before writing it.

### Cloudflare Workers env

Env vars bind at _request_ time. Read `process.env.X` inside handlers, never at module scope.

---

## i18n

All user-visible strings flow through `react-i18next` with the namespaces in `src/locales/{en,nb}/`. Add a key to both locales whenever you add user-facing copy. Never hard-code English in JSX.

---

## Testing

### Component tests

`*.test.{ts,tsx}` next to the code under test. Vitest + jsdom; global mocks in `tests/setup-ui.ts`. Use Testing Library:

```typescript
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, it, expect, vi } from "vitest";

describe("UploadMapDialog", () => {
  it("calls onComplete after parsing", async () => {
    const onComplete = vi.fn();
    render(<UploadMapDialog open onOpenChange={vi.fn()} onComplete={onComplete} />);
    await userEvent.click(screen.getByRole("button", { name: /upload/i }));
    expect(onComplete).toHaveBeenCalled();
  });
});
```

Query by accessible role / label first, fall back to `data-testid`.

### E2E tests

`tests/e2e/`, Playwright. Page objects live in `tests/e2e/helpers/page-objects/`. Each test gets a fresh browser context, so IndexedDB starts empty and no cleanup is needed.

---

## Logging & error handling

- Never use `console.error` for production code paths (a centralized `logger` is planned; until then, prefer letting errors propagate to the route `errorComponent`).
- Server errors flow through the request middleware in `src/start.ts` (`errorMiddleware`) and the `normalizeCatastrophicSsrResponse` wrapper in `src/server.ts`.
- Toast user-facing messages via `sonner`'s `toast(...)`.

---

## Commit messages

```text
<type>(MAP-NNN)[!]: <description>
```

Types: `feat`, `fix`, `chore`, `docs`, `style`, `refactor`, `perf`, `test`, `build`, `ci`, `revert`. `!` marks breaking changes. Examples:

- `feat(MAP-12): Add GPX export`
- `fix(MAP-7): Resolve opacity slider on iOS`
- `refactor(MAP-1)!: Drop legacy local-only storage path`

---

## Pre-commit gate

`.husky/pre-commit` runs:

1. `npx lint-staged` — Prettier check on staged files, plus `markdownlint-cli2` (MD040) on staged Markdown
2. `npm run validate:translations`
3. `npm run lint`
4. `npm run typecheck`

All four must pass. Don't bypass with `--no-verify` unless you're committing a config change that fixes the gate itself.
