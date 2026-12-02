import { type ReactElement } from "react";

import logoUrl from "@/assets/mapvald-logo.svg";
import { cn } from "@/lib/utils";

interface WordmarkProps {
  /* Mark size in px. The three the product uses: 28 in the compact map header,
   * 32 in the footer and menu tray, 36 on the landing header and auth card. */
  size?: 28 | 32 | 36;
  /* Mark only, for the places the word would wrap. */
  showName?: boolean;
  className?: string;
}

/* The logo-and-name lockup. The mark is a rounded, hairline-bordered tile; the
 * word is Fraunces semibold, tracking tight.
 *
 * Extracted because it was written inline in three places and the sizes had
 * already drifted apart. The `alt` is empty on purpose — the word beside it is
 * the accessible name, so describing the mark too makes a screen reader say
 * "Mapvald" twice. */
export const Wordmark = ({
  size = 32,
  showName = true,
  className,
}: WordmarkProps): ReactElement => (
  /* `flex w-fit`, not `inline-flex`.
   *
   * An inline-level box aligns on its parent's text baseline, and for an
   * inline-flex the baseline is the bottom edge of its first item — the mark.
   * The parent's line-height then reserves descender space *below* that,
   * inside the wrapper. In the app header that made the 28px lockup sit in a
   * 34px anchor, so `items-center` centred the anchor and left the logo 3.5px
   * high: 10.5px of gap above, 17.5px below.
   *
   * Block-level takes it out of baseline alignment entirely; `w-fit` keeps it
   * shrink-to-fit so the centred lockups in the footer still centre. Fixing it
   * here rather than at each call site means the component does not depend on
   * its parent happening to be a flex container. */
  <span
    className={cn("flex w-fit min-w-0 items-center", size >= 32 ? "gap-2.5" : "gap-2", className)}
  >
    <img
      src={logoUrl}
      alt=""
      width={size}
      height={size}
      style={{ height: size, width: size }}
      className="shrink-0 rounded-md border border-border"
    />
    {showName ? (
      <span
        className={cn(
          "truncate font-display font-semibold tracking-[-0.025em] text-foreground",
          size >= 36 ? "text-2xl" : size >= 32 ? "text-xl" : "text-lg",
        )}
      >
        Mapvald
      </span>
    ) : undefined}
  </span>
);
