import { type ReactElement } from "react";
import { useTranslation } from "react-i18next";
import { Layers } from "lucide-react";

import { MapChip } from "@/components/MapChip";
import { type ActiveMapState } from "../MapPage.types";

interface MapInfoStackProps {
  active: ActiveMapState | null;
  extraOverlays: ActiveMapState[];
  onRemoveOverlay: (id: string) => void;
}

/* The bottom-left stack: which map you are looking at and what is stacked on it.
 *
 * It lifts above the opacity panel whenever one is on screen, and above the
 * cookie banner whenever that is showing — --consent-inset is the banner's live
 * height and resolves to 0px once dismissed. Before that term existed the banner
 * sat squarely on top of this stack on a first visit. */
export const MapInfoStack = ({
  active,
  extraOverlays,
  onRemoveOverlay,
}: MapInfoStackProps): ReactElement => {
  const { t } = useTranslation();
  const lifted = active !== null || extraOverlays.length > 0;

  return (
    <div
      id="MapInfoStack"
      className={`absolute left-3 z-[1000] flex max-w-[calc(100%-1.5rem)] flex-col items-start gap-2 sm:left-4 sm:max-w-[60%] ${
        lifted
          ? "bottom-[calc(5.25rem+var(--consent-inset,0px))] sm:bottom-[calc(5.75rem+var(--consent-inset,0px))]"
          : "bottom-[calc(0.75rem+var(--consent-inset,0px))] sm:bottom-[calc(1rem+var(--consent-inset,0px))]"
      }`}
    >
      {active && <MapChip data-testid="active-map-chip">{active.map.name}</MapChip>}
      {extraOverlays.length > 0 && (
        <div className="flex max-w-full flex-wrap gap-1.5">
          {extraOverlays.map((overlay) => (
            <MapChip
              key={overlay.map.id}
              Icon={Layers}
              onRemove={(): void => onRemoveOverlay(overlay.map.id)}
              /* Names the overlay, because several of these can be on screen at
                 once and identical "Remove" buttons tell a screen-reader user
                 nothing about which is which. */
              removeLabel={t("removeOverlay")}
              className="max-w-[160px]"
            >
              {overlay.map.name}
            </MapChip>
          ))}
        </div>
      )}
    </div>
  );
};
