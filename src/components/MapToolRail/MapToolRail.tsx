import { Fragment, type ReactElement } from "react";

import { cn } from "@/lib/utils";
import { RailButton } from "./components/RailButton";
import { type RailAction } from "./MapToolRail.types";

interface MapToolRailProps {
  /* Groups in rail order: import · position · overlay · capture · sync. An empty
   * group is dropped along with the separator that would have preceded it, so
   * callers can filter actions out without leaving a stray rule behind. */
  groups: ReadonlyArray<ReadonlyArray<RailAction>>;
  className?: string;
}

/* The map page's floating action rail.
 *
 * The actions used to be a right-aligned column of labelled buttons, so every
 * row was a different width and the stack read as a ragged edge torn down the
 * side of the map. This groups them into one card of fixed 40px squares —
 * symmetrical, with hairline separators between groups — and moves each label
 * into a popover rather than letting it set the width.
 *
 * That also buys back map: at 390px the widest of those buttons took roughly a
 * third of the screen. */
export const MapToolRail = ({ groups, className }: MapToolRailProps): ReactElement => {
  const filled = groups.filter((group) => group.length > 0);

  return (
    <div
      id="MapToolRail"
      data-testid="map-tool-rail"
      className={cn(
        "flex flex-col items-center gap-1 rounded-2xl border border-border p-1.5",
        "bg-card/95 shadow-md backdrop-blur",
        className,
      )}
    >
      {filled.map((group, index) => (
        <Fragment key={group[0].id}>
          {index > 0 ? (
            <span aria-hidden="true" className="my-0.5 h-px w-6 bg-border" />
          ) : undefined}
          {group.map((action) => (
            <RailButton key={action.id} action={action} />
          ))}
        </Fragment>
      ))}
    </div>
  );
};
