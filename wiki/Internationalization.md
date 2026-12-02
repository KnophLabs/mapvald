# Internationalization

Mapvald ships in **English** and **Norwegian Bokmål**. Every user-facing string
goes through `react-i18next`.

## Choosing the language

There is no separate "default language" setting — the resolution order is:

1. **An explicit choice**, stored in the `mapvald.locale` cookie. It wins on both
   the server and the client, so the next SSR render already knows.
2. **The browser**, negotiated from `Accept-Language`. Any Norwegian variant —
   Bokmål `nb`, Nynorsk `nn`, generic `no` — resolves to Norwegian; everything
   else falls back to English.

A cookie rather than `localStorage` is deliberate: SSR has to read it. A value
only the client could see would render the page in the wrong language first and
correct it after hydration, which is the flash this design exists to avoid.

### Two modules, on purpose

| File                        | Knows about                                       |
| --------------------------- | ------------------------------------------------- |
| `src/lib/acceptLanguage.ts` | RFC 9110 header syntax. **No** Mapvald languages. |
| `src/lib/i18n.ts`           | Which languages we ship, and their aliases.       |

The parser turns a header into ranges ordered by preference; `i18n.ts` decides
which of them we can serve. They were one function until the split, and that
function accumulated **three separate defects in about thirty lines**, every one
a parsing bug wearing a language-selection costume:

- `startsWith("no")` also matched `nope` and `norwegian-ish`, so a header asking
  for English rendered Norwegian.
- `Number.parseFloat("0.8junk")` returns `0.8` — a weight the client never sent.
- `Number("")` returns `0`, so a bare `q=` read as "not acceptable" and dropped
  a language that had been asked for.

### Adding a language

Four steps, all in `i18n.ts` and `locales/`:

1. A member on the **`SupportedLocale`** enum.
2. A **translation file** under `src/locales/`, with every key the reference
   locale has — `npm run validate:translations` is the gate.
3. An entry in **`resources`**, wiring the file to the locale.
4. An entry in **`LOCALE_BY_SUBTAG`**, plus any aliases that should land on it.

`isSupported` is derived from the enum, so it needs nothing — and **the parser
needs no changes at all**, for a new locale, a region-specific one, or another
alias. That is the boundary the split buys.

### What the parser honours

- **Quality values over written order.** Browsers write most-preferred-first, so
  for anything Chrome or Safari sends the two agree — but a proxied or
  hand-ordered header can disagree, and `en;q=0.3,nb;q=0.9` asks plainly for
  Norwegian.
- **Ties keep written order**, which is itself a statement of preference.
  `Array.prototype.sort` is stable, so this falls out for free.
- **`q=0` means "not acceptable"** and the range is dropped.
- **A malformed weight defaults to 1** — ignore the weight, not the language.
  Covers partially-numeric, out-of-range, empty and non-numeric values.
- **The wildcard `*` resolves to our own first preference** rather than being
  skipped, so `de;q=0.9,*;q=0.5` gives English. It cannot outrank a language we
  actually ship: `*;q=0.5,nb;q=0.9` still gives Norwegian.
- **Unsupported languages are skipped, not fatal.** `de;q=0.9,nb;q=0.8,en;q=0.1`
  resolves to Norwegian — German is not on offer, and of what is, Norwegian is
  the more wanted.
- Repeated tags keep the first mention; case and whitespace are normalised.

`src/lib/acceptLanguage.test.ts` covers the header syntax and
`src/lib/i18n.test.ts` the language mapping.

## Layout

```text
src/lib/i18n.ts        setup, locale detection, SSR instance factory
src/locales/en.json    English copy
src/locales/nb.json    Norwegian copy
```

Both locale files are **flat, single-namespace** JSON. There is one
`"translation"` namespace per language, so every component can use a bare
`useTranslation()` and `t("key")` with no namespace argument.

> Older text under `.github/` describes `src/locales/{en,nb}/` namespace
> _folders_. That is not the current layout — it is two flat files.

## Adding a string

1. Add the key to **`en.json` and `nb.json`**. Both, always.
2. Use it: `t("myKey")`.
3. Run `npm run validate:translations`.

A hardcoded string in JSX is a defect. So is a key added to only one locale —
the validator fails the commit and CI on key drift, so this is caught, not
merely discouraged.

## Locale resolution

`SupportedLocale` is an enum (`En`, `Nb`), and the choice is persisted in the
`mapvald.locale` cookie.

`detectLocale()` maps a language tag or an `Accept-Language` list to a supported
locale: **any** Norwegian variant — Bokmål `nb`, Nynorsk `nn`, generic `no` —
resolves to Norwegian; everything else falls back to English.

## SSR: one i18n instance per render

This is the part worth understanding before touching `src/router.tsx`:

```ts
if (typeof document !== "undefined") {
  i18n = clientI18n; /* the browser reuses its session instance */
} else {
  i18n = createI18nInstance(resolveLocale()); /* the server builds a fresh one */
}
```

The server creates a **new instance per request**, in that request's locale
(cookie first, then `Accept-Language`). A single shared server instance would
race across concurrent requests and occasionally serve the wrong language. The
instance is passed through router context to `__root`, so server and client
hydrate in the same language.

`resolveLocale()` is wrapped in a `try` because prerendering has no request
context; it falls back to English there.

## Switching language

`LanguageSwitcher` writes the cookie and updates the active instance. There is
an e2e spec covering locale hydration, because a mismatch between SSR output and
the client's first render is exactly the class of bug this design exists to
prevent.

## Under test

`tests/setup-ui.ts` mocks `react-i18next` globally, so component tests assert
against keys rather than translated copy. Do not fight the mock by rendering a
real provider unless the test is specifically about translation.

## Conventions

- Keys are `camelCase` and grouped by feature prefix where it helps
  (`consent.*`, `settings.*`, `nav.*`).
- Keep copy in the locale files, not in component constants.
- New error states need a key pair too — see `lib/uploadErrors.ts` in
  [[GeoPDF Parsing]].

## See also

- [[Coding Standards]] · [[Testing]] · [[Architecture]]
