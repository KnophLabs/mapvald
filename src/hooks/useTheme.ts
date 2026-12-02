import { useEffect, useSyncExternalStore } from "react";

import { applyTheme, getTheme, setTheme, subscribeTheme } from "@/lib/theme";
import { Theme } from "@/types/Theme.types";

interface UseTheme {
  /* The theme actually rendering — a stored choice, or the OS preference. */
  theme: Theme;
  /* Record an explicit choice. Stops following the OS from here on. */
  select: (theme: Theme) => void;
  /* Flip to the other theme. Also an explicit choice. */
  toggle: () => void;
}

/* React binding for the theme store. useSyncExternalStore keeps the component in
 * step with cross-tab changes, in-tab changes and the OS media query.
 *
 * The server snapshot is always Light. That is not a guess about the visitor —
 * it is the only value SSR can produce without reading their browser, and it
 * costs nothing because the class on <html> is set by the pre-paint script in
 * __root.tsx, not by this hook. So the page paints in the right theme regardless
 * of what this returns during hydration; only the toggle's own active half
 * settles a moment later. */
export const useTheme = (): UseTheme => {
  const theme = useSyncExternalStore(subscribeTheme, getTheme, () => Theme.Light);

  /* Re-assert the class after hydration. The pre-paint script already set it, so
   * this is normally a no-op — but it also covers the case where that script was
   * blocked (CSP, an extension) and keeps the DOM agreeing with what we render. */
  useEffect(() => {
    applyTheme(theme);
  }, [theme]);

  return {
    theme,
    select: setTheme,
    toggle: () => setTheme(theme === Theme.Dark ? Theme.Light : Theme.Dark),
  };
};
