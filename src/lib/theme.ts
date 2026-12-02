/* Theme state — the single source of truth for whether the app renders light or
 * dark.
 *
 * The app has shipped a complete `.dark` token scope since the beginning and no
 * way to reach it. This module is that way. It deliberately stays small: the
 * choice is a browser preference, so it lives in this browser and nowhere else.
 *
 * Two states, three behaviours:
 *
 * - **Nothing stored** — follow the operating system, and keep following it.
 *   `subscribeTheme` listens to the media query in this state, so flipping the
 *   OS to dark while the app is open flips the app too.
 * - **A stored choice** — it wins permanently, and the media query is ignored.
 *   Someone who picked light on a dark-mode laptop meant it.
 *
 * The class on <html> is applied twice over: once by the inline script in
 * __root.tsx before first paint (so SSR never flashes light), and thereafter by
 * `setTheme`. Both use the key and class name below, which is why they are
 * exported rather than repeated as literals. */

import { Theme } from "@/types/Theme.types";

/* Namespaced to match the app's other keys (mapvald.locale, mapvald.consent.*).
 * The pre-paint script in __root.tsx hardcodes this string — it runs before any
 * module loads, so it cannot import it. Change one, change both. */
export const THEME_KEY = "mapvald.theme";

/* Tailwind's dark variant is `@custom-variant dark (&:is(.dark *))`, so the
 * scope is this class on an ancestor. It goes on <html> rather than a wrapper so
 * Radix content portalled to <body> inherits it too. */
export const DARK_CLASS = "dark";

const DARK_QUERY = "(prefers-color-scheme: dark)";

/* Fired in-tab when the value changes; the native "storage" event only fires in
 * *other* tabs, and the toggle has to update in the tab you clicked it in. */
const CHANGE_EVENT = "mapvald:theme-change";

const hasWindow = (): boolean => typeof window !== "undefined";

/* Mirrors the fallback in lib/consent.ts, and for the same reason: localStorage
 * can throw (private mode, blocked storage, quota). Without this a click would
 * appear to do nothing on the next read, so the toggle would spring back. */
let sessionTheme: Theme | undefined = undefined;
let storageWriteFailed = false;

const readSystemTheme = (): Theme => {
  if (!hasWindow() || typeof window.matchMedia !== "function") return Theme.Light;
  return window.matchMedia(DARK_QUERY).matches ? Theme.Dark : Theme.Light;
};

/* The explicit choice, or undefined when the visitor has never picked one.
 * Callers use "undefined" to mean "still following the system". */
export const getStoredTheme = (): Theme | undefined => {
  if (!hasWindow()) return undefined;
  if (storageWriteFailed) return sessionTheme;
  try {
    const raw = window.localStorage.getItem(THEME_KEY);
    return raw === Theme.Light || raw === Theme.Dark ? raw : undefined;
  } catch {
    return sessionTheme;
  }
};

/* What the OS is asking for right now. */
export const getSystemTheme = (): Theme => readSystemTheme();

/* The theme to actually render: an explicit choice if there is one, else the
 * system preference. */
export const getTheme = (): Theme => getStoredTheme() ?? readSystemTheme();

/* Put the class on <html>. Exported because the app applies the theme on mount
 * as well as on change — the pre-paint script covers first paint, but a client
 * navigation into a freshly mounted tree still needs the class to agree. */
export const applyTheme = (theme: Theme): void => {
  if (typeof document === "undefined") return;
  document.documentElement.classList.toggle(DARK_CLASS, theme === Theme.Dark);
};

/* Record an explicit choice, apply it, and notify listeners in this tab. From
 * here on the OS preference is ignored for this visitor. */
export const setTheme = (theme: Theme): void => {
  if (!hasWindow()) return;
  sessionTheme = theme;
  try {
    window.localStorage.setItem(THEME_KEY, theme);
  } catch {
    /* Not persisted across reloads, but this session honours the choice. */
    storageWriteFailed = true;
  }
  applyTheme(theme);
  window.dispatchEvent(new CustomEvent<Theme>(CHANGE_EVENT, { detail: theme }));
};

/* Subscribe to theme changes: this tab via CHANGE_EVENT, other tabs via the
 * native storage event, and the OS via the media query.
 *
 * The media-query listener is attached unconditionally but its handler is a
 * no-op once a choice is stored — checked at fire time rather than at subscribe
 * time, because the visitor may make their first choice while this subscription
 * is live and the listener would otherwise keep overriding it. */
export const subscribeTheme = (listener: () => void): (() => void) => {
  if (!hasWindow()) return () => {};

  const onChange = (): void => listener();
  const onStorage = (event: StorageEvent): void => {
    if (event.key === THEME_KEY) listener();
  };
  const onSystemChange = (): void => {
    if (getStoredTheme() !== undefined) return;
    /* Still following the OS, so the rendered theme just changed underneath us. */
    applyTheme(readSystemTheme());
    listener();
  };

  window.addEventListener(CHANGE_EVENT, onChange);
  window.addEventListener("storage", onStorage);

  const query = typeof window.matchMedia === "function" ? window.matchMedia(DARK_QUERY) : undefined;
  query?.addEventListener?.("change", onSystemChange);

  return () => {
    window.removeEventListener(CHANGE_EVENT, onChange);
    window.removeEventListener("storage", onStorage);
    query?.removeEventListener?.("change", onSystemChange);
  };
};
