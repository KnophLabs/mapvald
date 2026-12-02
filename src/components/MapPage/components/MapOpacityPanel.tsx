import { type ReactElement } from "react";
import { useTranslation } from "react-i18next";

import { Slider } from "@/components/ui/slider";

/* The floating panels share the left gutter with the info stack above them, so
 * the map chrome reads as one column down the left edge rather than three
 * unrelated islands. The width stops short of the tool rail on the right —
 * 52px of rail plus an 8px gap, on top of the gutter on each side — so a wide
 * panel can never slide underneath it. */
export const PANEL_WIDTH = "w-[min(420px,calc(100%-5.25rem))] sm:w-[min(420px,calc(100%-5.75rem))]";

interface MapOpacityPanelProps {
  /* 0..1. */
  opacity: number;
  onOpacityChange: (opacity: number) => void;
}

/* The opacity control, floating at the bottom-left of the map.
 *
 * The bottom offset carries --consent-inset so the cookie banner cannot cover it
 * on a visitor's first look at the map; the term resolves to 0px once the banner
 * is gone. */
export const MapOpacityPanel = ({
  opacity,
  onOpacityChange,
}: MapOpacityPanelProps): ReactElement => {
  const { t } = useTranslation();

  return (
    <div
      id="MapOpacityPanel"
      className={`absolute bottom-[calc(0.75rem+var(--consent-inset,0px))] left-3 z-[1000] rounded-2xl bg-card/95 p-3 shadow-md backdrop-blur sm:bottom-[calc(1rem+var(--consent-inset,0px))] sm:left-4 sm:p-4 ${PANEL_WIDTH}`}
    >
      <div className="mb-2 flex items-center justify-between text-xs text-muted-foreground">
        <span>{t("opacity")}</span>
        <span data-testid="opacity-value">{Math.round(opacity * 100)}%</span>
      </div>
      <Slider
        id="OpacitySlider"
        value={[opacity * 100]}
        onValueChange={(value): void => onOpacityChange((value[0] ?? 75) / 100)}
        min={0}
        max={100}
        step={1}
      />
    </div>
  );
};
