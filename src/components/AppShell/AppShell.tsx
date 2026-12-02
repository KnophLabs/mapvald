import { useRouterState } from "@tanstack/react-router";
import { useEffect, useState, type ReactElement, type ReactNode } from "react";

import { ClientOnly } from "@/components/ClientOnly";
import { AppHeader } from "./components/AppHeader";
import { AppMenuTray } from "./components/AppMenuTray";

interface AppShellProps {
  children: ReactNode;
  /* When true, the shell uses a compact bar suited for the map page (no scroll). */
  compact?: boolean;
}

export const AppShell = ({ children, compact = false }: AppShellProps): ReactElement => {
  const [open, setOpen] = useState<boolean>(false);
  const pathname = useRouterState({ select: (s) => s.location.pathname });

  /* Close the tray whenever the route changes. Without this, clicking a link
   * inside the Sheet can briefly re-open it after navigation, because Radix
   * restores focus to the trigger once the content unmounts. */
  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  return (
    /* `dvh`, never `vh`. On mobile `100vh` is the LARGE viewport — the height
       with the URL bar hidden — so while the bar is showing the document is
       ~60-90px taller than the visible area and the page scrolls by exactly
       that much. On the map page that pushed the opacity slider off screen until
       you scrolled, and it appeared to fix itself once the bar auto-hid. `dvh`
       tracks the actual visible area as browser chrome shows and hides.

       Compact is the map page, which should be exactly the viewport and never
       scroll — hence a fixed height plus overflow-hidden rather than a
       min-height. */
    <div
      id="AppShell"
      data-testid="app-shell"
      className={`flex flex-col bg-background ${compact ? "h-dvh overflow-hidden" : "min-h-dvh"}`}
    >
      <AppHeader compact={compact} onOpenMenu={(): void => setOpen(true)} />
      {/* Client-only: the tray reads the session, the tier, the stored theme and
          the stored locale, none of which SSR can see. Rendering it on the
          server would ship a tray showing the wrong state until hydration —
          and it is closed on first paint anyway, so there is nothing to lose. */}
      <ClientOnly>
        <AppMenuTray open={open} onOpenChange={setOpen} pathname={pathname} />
      </ClientOnly>
      {children}
    </div>
  );
};
