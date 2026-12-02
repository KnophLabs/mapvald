import { type ReactElement } from "react";

import { cn } from "@/lib/utils";

/* A map-legend divider: a hairline fading in from both sides into a gold
 * locator diamond.
 *
 * Extracted because the same markup was written out in both the landing footer
 * and the menu tray, and the two had already drifted.
 *
 * The diamond is a square rotated 45° with a 3px ring of the page colour punched
 * around it, so the hairline appears to pass behind rather than through it. That
 * ring is why the component needs to know its ground: on --background it is
 * invisible, but on a filled surface it would read as a bright halo. Only the
 * page-coloured case exists today, which is why there is no prop for it — add
 * one when a second ground turns up, not before. */
interface LegendDividerProps {
  /* Container id, supplied by the caller rather than fixed.
   *
   * The divider has two mount sites — the menu tray and the site footer — which
   * do not share a page today, but nothing enforces that. A hardcoded id would
   * become a duplicate the moment they did, which is the bug already fixed on
   * ThemeToggle earlier in this branch. Same shape as that fix. */
  id: string;
  className?: string;
}

export const LegendDivider = ({ id, className }: LegendDividerProps): ReactElement => (
  /* Test ids rather than roles: the whole thing is aria-hidden, so there is no
     accessible name to query by, and asserting on child position instead breaks
     the moment anything is nested. */
  <div
    id={id}
    aria-hidden="true"
    data-testid="legend-divider"
    className={cn("flex items-center gap-3", className)}
  >
    <span className="h-px flex-1 bg-gradient-to-r from-transparent to-border" />
    <span
      data-testid="legend-divider-diamond"
      className="h-2 w-2 rotate-45 bg-accent shadow-[0_0_0_3px_var(--color-background)] ring-1 ring-accent/30"
    />
    <span className="h-px flex-1 bg-gradient-to-l from-transparent to-border" />
  </div>
);
