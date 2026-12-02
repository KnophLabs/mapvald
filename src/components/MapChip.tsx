import { type ComponentType, type ReactElement, type ReactNode } from "react";
import { X } from "lucide-react";
import { useTranslation } from "react-i18next";

import { cn } from "@/lib/utils";

export enum MapChipTone {
  Card = "card",
  Brand = "brand",
  /* The live-recording pill. Destructive, because it is the one thing on the map
   * that is consuming battery and will keep doing so until it is stopped. */
  Recording = "recording",
}

interface MapChipProps {
  Icon?: ComponentType<{ className?: string }>;
  tone?: MapChipTone;
  children: ReactNode;
  /* Renders a trailing dismiss button. Used by the extra-overlay chips, where
   * removing the overlay is the chip's whole purpose. */
  onRemove?: () => void;
  /* Names what is being removed, so the dismiss button does not announce as a
   * bare "Remove" repeated once per overlay. */
  removeLabel?: string;
  className?: string;
  "data-testid"?: string;
}

/* The pills that float over the map: the active map's name, each extra overlay,
 * and the recording indicator.
 *
 * Always fully rounded, translucent card with a blur and a medium shadow, so
 * they lift off Leaflet without hiding it. Legibility over an arbitrary map is
 * bought with an opaque-enough capsule rather than a scrim — there is no
 * photography here to protect against, just whatever the user's own map happens
 * to be underneath. */
export const MapChip = ({
  Icon,
  tone = MapChipTone.Card,
  children,
  onRemove,
  removeLabel,
  className,
  "data-testid": testId,
}: MapChipProps): ReactElement => {
  const { t } = useTranslation();

  return (
    <span
      data-testid={testId}
      className={cn(
        "inline-flex max-w-full items-center gap-1.5 rounded-full px-3 py-1.5",
        "text-xs font-medium shadow-md backdrop-blur",
        tone === MapChipTone.Card && "bg-card/95 text-foreground",
        tone === MapChipTone.Brand && "bg-primary/10 text-primary",
        tone === MapChipTone.Recording && "bg-destructive/95 text-destructive-foreground",
        className,
      )}
    >
      {Icon ? <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" /> : undefined}
      <span className="truncate">{children}</span>
      {onRemove ? (
        <button
          type="button"
          onClick={onRemove}
          aria-label={removeLabel ?? t("actions.remove")}
          className="grid shrink-0 place-content-center rounded-full p-0.5 text-current transition-colors hover:bg-foreground/10 focus-visible:ring-ring/50 focus-visible:ring-[3px] focus-visible:outline-none"
        >
          <X className="h-3 w-3" aria-hidden="true" />
        </button>
      ) : undefined}
    </span>
  );
};
