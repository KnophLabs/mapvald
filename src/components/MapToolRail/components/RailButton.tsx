import { useEffect, useRef, useState, type ReactElement } from "react";
import { Loader2 } from "lucide-react";

import { cn } from "@/lib/utils";
import { RailTone, type RailAction } from "../MapToolRail.types";

/* How long a press has to be held before it counts as "explain this", rather
 * than as a tap that missed. Long enough not to fire on a normal tap, short
 * enough that a user probing an unfamiliar glyph does not give up first. */
const LONG_PRESS_MS = 400;
/* The hover popover's delay. Short — the pointer is already on the target. */
const HOVER_DELAY_MS = 120;

interface RailButtonProps {
  action: RailAction;
}

/* One 40px square in the tool rail, with the popover that names it.
 *
 * The popover replaces the native `title` tooltip, which arrives after ~1s in OS
 * chrome that ignores the brand entirely, and carries only one line.
 *
 * **It also opens on long-press**, which the design did not call for. Hover does
 * not exist on touch, and Mapvald is used one-handed in the field — leaving the
 * rail as eleven unlabelled glyphs on the device most people actually use it on
 * was not a trade worth making. A long press opens the same capsule; releasing
 * closes it, and the click that a press-and-release would otherwise fire is
 * suppressed, so holding "Record track" to read what it does cannot start a
 * recording. */
export const RailButton = ({ action }: RailButtonProps): ReactElement => {
  const {
    id,
    Icon,
    label,
    hint,
    tone = RailTone.Quiet,
    active,
    disabled = false,
    busy = false,
    onClick,
  } = action;

  const [open, setOpen] = useState<boolean>(false);
  const openTimer = useRef<number | undefined>(undefined);
  /* Set when a long press opened the popover, so the click that follows the
   * release can be swallowed. Cleared on the next press. */
  const suppressClick = useRef<boolean>(false);

  const inert = disabled || busy;

  const clearTimer = (): void => {
    if (openTimer.current !== undefined) {
      window.clearTimeout(openTimer.current);
      openTimer.current = undefined;
    }
  };

  useEffect(() => clearTimer, []);

  const openAfter = (delay: number, viaLongPress: boolean): void => {
    clearTimer();
    openTimer.current = window.setTimeout(() => {
      setOpen(true);
      if (viaLongPress) suppressClick.current = true;
    }, delay);
  };

  const close = (): void => {
    clearTimer();
    setOpen(false);
  };

  return (
    <div className="relative inline-flex">
      <button
        type="button"
        aria-label={label}
        /* Passed straight through, undefined included. A toggle that is off has
           to say aria-pressed="false" — dropping the attribute would make it
           announce as an ordinary button that cannot be switched — while a
           one-shot action omits `active` entirely and gets no attribute. */
        aria-pressed={active}
        aria-describedby={open && hint !== undefined ? `${id}-hint` : undefined}
        /* Without this a busy button announces only as dimmed, with nothing to
           say work is under way — the spinner is decorative and hidden. */
        aria-busy={busy || undefined}
        disabled={inert}
        data-testid={`rail-${id}`}
        onClick={(): void => {
          if (suppressClick.current) {
            suppressClick.current = false;
            return;
          }
          onClick?.();
        }}
        /* Pointer events rather than mouse/touch pairs: one code path for mouse,
           pen and finger, and no synthetic-mouse double-fire on touch. */
        onPointerEnter={(event): void => {
          if (event.pointerType === "touch") return;
          openAfter(HOVER_DELAY_MS, false);
        }}
        onPointerLeave={close}
        onPointerDown={(event): void => {
          suppressClick.current = false;
          if (event.pointerType !== "touch") return;
          openAfter(LONG_PRESS_MS, true);
        }}
        onPointerUp={(event): void => {
          if (event.pointerType !== "touch") return;
          close();
        }}
        onPointerCancel={close}
        /* Keyboard users get the same explanation on focus. */
        onFocus={(): void => setOpen(true)}
        onBlur={close}
        className={cn(
          "inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-md",
          "transition-colors focus-visible:ring-ring/50 focus-visible:ring-[3px] focus-visible:outline-none",
          /* The press-and-hold must not select the label or pop the OS callout. */
          "touch-none select-none",
          tone === RailTone.Primary && "bg-primary text-primary-foreground hover:bg-primary/90",
          tone === RailTone.Danger &&
            "bg-destructive text-destructive-foreground hover:bg-destructive/90",
          tone === RailTone.Quiet &&
            (active === true
              ? "bg-secondary text-primary hover:bg-secondary"
              : "text-foreground hover:bg-secondary"),
          inert && "cursor-not-allowed opacity-50",
        )}
      >
        {busy ? (
          <Loader2 className="h-[18px] w-[18px] animate-spin" aria-hidden="true" />
        ) : (
          <Icon className="h-[18px] w-[18px]" aria-hidden="true" />
        )}
      </button>

      {open ? (
        <span
          role="tooltip"
          id={hint !== undefined ? `${id}-hint` : undefined}
          data-testid={`rail-${id}-popover`}
          /* Opens to the left: the rail is pinned to the right edge of the map,
             so anything opening rightwards would be clipped by the viewport. */
          className={cn(
            "pointer-events-none absolute top-1/2 right-[calc(100%+10px)] z-20 w-max max-w-58 -translate-y-1/2",
            "rounded-lg border border-border bg-card/97 shadow-lg backdrop-blur",
            hint !== undefined ? "px-3 py-2" : "px-2.5 py-1.5",
          )}
        >
          <span className="block text-xs font-semibold whitespace-nowrap text-foreground">
            {label}
          </span>
          {hint !== undefined ? (
            <span className="mt-0.5 block text-[11px] leading-snug text-muted-foreground">
              {hint}
            </span>
          ) : undefined}
        </span>
      ) : undefined}
    </div>
  );
};
