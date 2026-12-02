import { type ComponentType } from "react";

/* How a rail action is filled. `quiet` is the default — transparent until
 * hovered, or a secondary fill when it represents an engaged state. */
export enum RailTone {
  /* The single most important action on the rail (upload). */
  Primary = "primary",
  /* Destructive, and only while it is genuinely destructive — the record button
   * takes this once recording is running and it means "stop". */
  Danger = "danger",
  Quiet = "quiet",
}

export interface RailAction {
  /* Stable key, and the stem of the button's test id. */
  id: string;
  Icon: ComponentType<{ className?: string }>;
  /* The accessible name, and the popover's first line. */
  label: string;
  /* A second line explaining what the action does, or why it is unavailable.
   * Optional — a few actions need no more than their label. */
  hint?: string;
  tone?: RailTone;
  /* Declares this action a toggle, and says whether it is currently engaged.
   *
   * Providing it at all is what makes the button announce as a toggle: it maps
   * straight to aria-pressed, so `false` means "off" and omitting it means "not
   * a toggle". A one-shot action like Upload must omit it, or it would claim a
   * pressed state that does not exist — and a real toggle must provide it even
   * when off, or a screen reader cannot tell that it can be switched. */
  active?: boolean;
  disabled?: boolean;
  /* Swaps the glyph for a spinner and blocks the click. */
  busy?: boolean;
  onClick?: () => void;
}
