# Testing

Two tiers, two configs, two commands. Neither needs a database or any other
service — Mapvald has no backend.

| Tier          | Runner              | Environment  | Config                 |
| ------------- | ------------------- | ------------ | ---------------------- |
| **Component** | Vitest              | jsdom        | `vitest.config.ts`     |
| **E2E**       | Playwright Chromium | real browser | `playwright.config.ts` |

## Component tests

```bash
npm run test:component                      # all
npm run test:component -- src/lib/consent.test.ts   # one file
npm run test:name -- "clears GA cookies"    # by name
npm run test:coverage                       # with coverage
```

Tests are **co-located** with the code they cover, as `*.test.{ts,tsx}`. The
config picks up `**/*.test.{ts,tsx}` and excludes the e2e folder.

**Every component you create or edit gets a co-located test.** That is a
standing rule, not a nice-to-have.

Global setup is `tests/setup-ui.ts`, which mocks `matchMedia`,
`ResizeObserver`, `IntersectionObserver` and `react-i18next`. It also defines
`__APP_VERSION__`, mirroring `vite.config.ts`, so components that render the
version chip do not blow up.

```tsx
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, it, expect, vi } from "vitest";

describe("CookieConsentBanner", () => {
  it("hides after the visitor rejects", async () => {
    render(<CookieConsentBanner />);
    await userEvent.click(screen.getByRole("button", { name: /reject/i }));
    expect(screen.queryByTestId("cookie-consent")).not.toBeInTheDocument();
  });
});
```

Query by **accessible role or label first**, `data-testid` second.

### Two traps worth naming

- **A test must be able to fail.** An assertion on a value the test itself just
  set, or a mocked callback invoked directly, proves nothing.
- **Module state leaks between cases.** Anything read at import time — the
  clearest example is `analytics.ts` reading `VITE_GA_MEASUREMENT_ID` — needs
  `vi.resetModules()` plus a fresh dynamic import per case, and spies restored
  in `afterEach`.

## E2E tests

```bash
npm run test:e2e            # headless
npm run test:e2e:ui         # Playwright UI mode
```

Playwright starts the dev server itself (`npm run dev` on port `7090`, see
`tests/e2e/config.ts`) per `playwright.config.ts`. Nothing else needs to be
running.

**Each test gets a fresh browser context**, so IndexedDB and cookies start
empty — every spec arranges its own maps (usually by uploading a fixture from
`tests/maps/`) and there is no shared state to reset between runs. The one thing
every context is seeded with is a **denied analytics-consent** value in
localStorage, so the cookie banner does not sit over the bottom of the viewport
and swallow clicks; the consent spec removes it again for its own cases.

The e2e dev server runs with two env overrides (`webServer.env`):
`VITE_MAX_UPLOAD_MB=25`, so the oversized-file rejection can be exercised with a
small fixture, and a dummy `VITE_GA_MEASUREMENT_ID`, so the consent banner
exists to be tested.

> The suite runs with `workers: 1` and `fullyParallel: false` against a single
> dev server. Uploading and tiling the ~17 MB GeoPDF fixture is CPU-heavy, so
> keep it serial unless you have measured that parallel runs stay stable.

Specs are numbered so the ordering is explicit:

```text
tests/e2e/01-smoke.spec.ts
tests/e2e/02-maps/        upload, map functions, GPS, overlay controls,
                          GPX recording, manual align, upload errors,
                          GPX upload, georef crop
tests/e2e/04-shell/       tray colophon, locale hydration, cookie consent,
                          header alignment
```

Fixtures live in `tests/maps/` (a real GeoPDF, a plain PDF, a corrupt PDF and a
GPX route) and are named in `tests/e2e/config.ts`. Page objects live in
`tests/e2e/helpers/page-objects/`.

### E2E traps

- **Prefer asserting persisted state** over the widget you just clicked, so the
  test is about persistence rather than React state.
- **Tests can pass by absence.** A spec whose subject never renders will happily
  assert "not visible" forever. The cookie-consent spec, for instance, must
  first prove GA _can_ load before asserting it does not — which is why the e2e
  dev server runs with a dummy GA id.

## What CI runs

`.github/workflows/ci-pull.yml`, three tiers gated behind `CI Gate`:

| Tier | Job                                  | Runs on          |
| ---- | ------------------------------------ | ---------------- |
| 1    | Translations, lint, typecheck, build | ready-for-review |
| 2    | Vitest component                     | ready-for-review |
| 3    | Playwright E2E                       | ready-for-review |

**Draft PRs run nothing at all** — mark the PR Ready for review to start CI.
Back-merge branches skip CI entirely and the gate passes.

That makes the local suites your only signal while drafting, so run them
yourself rather than pushing and waiting. See [[CI and Releases]].

## Definition of Done

A fix without a test covering the fixed behaviour is not done. Report failures
honestly — a skipped suite is a skipped suite, not a pass. See [[Contributing]].

## See also

- [[Developer Setup]] · [[Coding Standards]] · [[CI and Releases]]
