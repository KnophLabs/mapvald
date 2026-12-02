# Theming

Mapvald renders in **light** or **dark**. The theme is a browser preference — it
is stored only in this browser (there are no accounts), never synced across
devices, and never reaches the server.

## What the visitor gets

- **First visit** — the app follows the operating system, and keeps following
  it. Flipping macOS or Windows to dark while Mapvald is open flips Mapvald too.
- **After they choose** — the choice wins permanently and the OS is ignored.
  Someone who picked light on a dark-mode laptop meant it.
- There is deliberately **no "System" option** in the toggle. System preference
  is the starting value, not a selectable third mode. The consequence: returning
  to "follow my OS" means clearing site data. That is the accepted trade for a
  two-state control.

The switch is `ThemeToggle` — a sun/moon pill. It appears in the app header and,
with `labels`, in Settings.

## How it works

| Piece                     | Where                            |
| ------------------------- | -------------------------------- |
| `Theme` enum              | `src/types/Theme.types.ts`       |
| Store (get/set/subscribe) | `src/lib/theme.ts`               |
| React binding             | `src/hooks/useTheme.ts`          |
| The control               | `src/components/ThemeToggle.tsx` |
| Pre-paint script          | `src/routes/__root.tsx`          |

Dark is a **class on `<html>`**, matching Tailwind's
`@custom-variant dark (&:is(.dark *))`. It goes on `<html>` rather than a
wrapper so Radix content portalled to `<body>` — dialogs, sheets, dropdowns —
inherits it too.

The store mirrors `src/lib/consent.ts`: a plain module with `getTheme`,
`setTheme` and `subscribeTheme`, bound into React with `useSyncExternalStore`,
so cross-tab changes and the OS media query both reach the UI. Like consent, it
keeps an in-memory fallback for when `localStorage` throws (private mode,
blocked storage) — without it a click would appear to do nothing on the next
read and the toggle would spring back.

Storage key: **`mapvald.theme`**, holding `light` or `dark`. Absent means "still
following the OS".

### The pre-paint script

> This is the load-bearing part. Do not remove it.

SSR cannot know the visitor's theme — the choice is in `localStorage` and the
fallback is a media query, neither of which exists on the server — so the HTML
always ships light. Without intervention the first frame is light for a
dark-mode visitor and then snaps: a full-page white flash on every cold load.

`__root.tsx` therefore emits a small synchronous script into `<head>`, before
`<body>` is parsed, which reads the key and toggles the class. By the time
anything paints, the class is right.

Two details that look wrong but are not:

- **`dangerouslySetInnerHTML`** is the only way to emit a synchronous inline
  script. The body is a module-scope string literal with no interpolation and no
  runtime input, so there is nothing for an attacker to reach.
- **`suppressHydrationWarning` on `<html>`** is required, not cosmetic. The
  script adds a class React did not render, which React reports as a hydration
  mismatch on every cold load in dark mode. It suppresses attribute differences
  on that element only — a genuine mismatch inside the tree still surfaces.

The script duplicates the storage key and class name as literals because it runs
before any module can be imported. `THEME_KEY` and `DARK_CLASS` in
`src/lib/theme.ts` document that pairing. **Change one, change both.**

## Writing themed components

Drive every colour from a token — `bg-background`, `text-foreground`,
`text-muted-foreground`, `border`, `bg-primary/10`. A hardcoded `white`, `#fff`
or fixed pale HSL becomes a white island the moment dark is on. See
[[Coding Standards]].

Both scopes live in `src/styles.css`: `:root` for light, `.dark` for dark. To add
a colour, add it to **both**, then register it in `@theme inline` as
`--color-<name>` so the Tailwind utility exists.

### Tokens beyond colour

| Token                            | Purpose                                                    |
| -------------------------------- | ---------------------------------------------------------- |
| `--map-canvas` / `--map-overlay` | The Leaflet canvas and the georeferenced sheet on it       |
| `--gps-gold`                     | The locator gold — GPS dot, manual-align handles           |
| `--consent-inset`                | The cookie banner's live height, so map chrome lifts clear |

`--consent-inset` is published by `CookieConsentBanner` itself, via a
ResizeObserver, and removed on unmount so the `var(--consent-inset, 0px)`
fallbacks take over. The banner is `fixed` and the map chrome is `absolute`
inside a different subtree, so nothing else can work out how much room to leave —
and before this the banner sat squarely on top of the map name and the opacity
panel on a visitor's first look at the map.

`--gps-gold` is **identical in both themes** and that is deliberate: gold is the
locator colour, never a surface, so it does not lighten the way the greens do.
The same goes for the white ring around the GPS dot and the alignment handles:
those sit on map content rather than on `--background`, and the ring is the
standard marker outline separating them from whatever map is underneath.

### The Leaflet canvas fights back

`.leaflet-container` is written **with the class doubled**:

```css
.leaflet-container.leaflet-container {
  background: var(--map-canvas);
}
```

That is not a typo. Leaflet's own stylesheet sets `background: #ddd` on the same
class, and it is imported dynamically at runtime — so it lands in the document
_after_ `styles.css` and wins on equal specificity. Doubling the class (0,2,0
against its 0,1,0) settles it regardless of load order without reaching for
`!important`.

Worth knowing because the failure is invisible in source review: the token looks
correctly applied, and only a computed-style check in a real browser shows the
canvas still painting flat grey. The map is the largest surface in the app, so
it was also the most visible way the theme could fail.

## Testing it

`src/lib/theme.test.ts` covers the store, including the two cases worth naming:
the OS flipping while no choice is stored (the app follows) and after one is
(the app does not). Both replace the global `matchMedia` mock with one whose
`matches` is a getter over a mutable flag — the store holds the
`MediaQueryList` it got at subscribe time, so swapping the whole mock mid-test
strands the listener and the change can never be delivered.

`theme.ts` keeps module-level fallback state, so each case does
`vi.resetModules()` and re-imports. See [[Testing]].

## See also

- [[Coding Standards]] · [[Internationalization]] · [[Testing]]
