import { type ComponentType, type ReactElement } from "react";
import { Link } from "@tanstack/react-router";

import { cn } from "@/lib/utils";

interface TrayNavRowProps {
  /* Omit to render a button instead of a link, for rows that act rather than
   * navigate. */
  to?: string;
  label: string;
  /* Omitted by the reference variant, which carries no glyph. */
  Icon?: ComponentType<{ className?: string }>;
  active?: boolean;
  /* Tints the row and its glyph primary. For the Upgrade nudge, which should
   * read as an offer rather than another destination. */
  tone?: "default" | "brand";
  /* "reference" is the About group — smaller and muted, so the legal links read
   * as reference material rather than as more navigation. The hierarchy is
   * carried by type, which is why there is no rule between them. Still 44px
   * tall: they are tapped on a phone like everything else here. */
  variant?: "default" | "reference";
  onClick?: () => void;
  "data-testid"?: string;
}

/* One row shape for every actionable line in the tray: icon gutter, 15px label,
 * 44px tall so it stays a comfortable touch target one-handed.
 *
 * The active row needs to beat both the page and a hover. --secondary is only a
 * shade off --background here, so selection gets a 10% primary wash, a hairline
 * in primary/25 and a medium-weight label; hover keeps the plain --secondary
 * fill. The label stays full-strength foreground rather than primary — as ink,
 * primary sits too close to its own wash in dark mode to read as emphasis.
 *
 * The gold diamond marks the selection. Deliberately without the locator ring
 * LegendDivider uses: that ring exists to punch the page colour through a
 * hairline the diamond straddles, and over the row's filled wash it reads as a
 * bright halo instead. */
export const TrayNavRow = ({
  to,
  label,
  Icon,
  active = false,
  tone = "default",
  variant = "default",
  onClick,
  "data-testid": testId,
}: TrayNavRowProps): ReactElement => {
  const reference = variant === "reference";

  const className = cn(
    "flex min-h-11 w-full items-center gap-2.5 rounded-md px-3 text-left",
    "transition-colors focus-visible:ring-ring/50 focus-visible:ring-[3px] focus-visible:outline-none",
    reference ? "text-xs" : "text-[0.9375rem]",
    tone === "brand"
      ? "text-primary"
      : reference
        ? "text-muted-foreground hover:text-foreground"
        : active
          ? "text-foreground"
          : "text-foreground/80",
    active ? "bg-primary/10 font-medium ring-1 ring-inset ring-primary/25" : "hover:bg-secondary",
  );

  const body = (
    <>
      {Icon ? <Icon className="h-4 w-4 shrink-0" /> : undefined}
      <span className="flex-1 truncate">{label}</span>
      {active ? <span aria-hidden="true" className="h-1.5 w-1.5 rotate-45 bg-accent" /> : undefined}
    </>
  );

  if (to === undefined) {
    return (
      <button type="button" onClick={onClick} className={className} data-testid={testId}>
        {body}
      </button>
    );
  }

  return (
    <Link to={to} onClick={onClick} className={className} data-testid={testId}>
      {body}
    </Link>
  );
};
