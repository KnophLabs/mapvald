import { useCallback, useState, type ReactElement } from "react";

import { MainMapView } from "@/components/MainMapView";
import { MapAreaSkeleton } from "@/components/skeletons/PageSkeletons";
import { ClientOnly } from "@/components/ClientOnly";
import { UploadMapDialog } from "@/components/UploadMapDialog";
import { ManualAlignDialog } from "@/components/ManualAlignDialog";
import { MapChip, MapChipTone } from "@/components/MapChip";
import { useGpsPosition } from "@/hooks/useGpsPosition";
import { useTranslation } from "react-i18next";
import { Circle } from "lucide-react";
import type { ParsedGeoPdf } from "@/types/GeoPdf.types";

import { MapActionRail } from "./components/MapActionRail";
import { MapInfoStack } from "./components/MapInfoStack";
import { MapOpacityPanel } from "./components/MapOpacityPanel";
import { OverlayPickerDialog } from "./components/OverlayPickerDialog";
import { useActiveMap } from "./hooks/useActiveMap";
import { useMapPreferences } from "./hooks/useMapPreferences";
import { useTrackRecording } from "./hooks/useTrackRecording";
import { type PendingAlignment } from "./MapPage.types";

/* The map page: a Leaflet canvas with floating chrome over it.
 *
 * This is a composition and nothing more. Each slice of state lives in its own
 * hook — what is on screen (useActiveMap), how it is drawn (useMapPreferences),
 * and what is being captured (useTrackRecording) — and each piece of chrome is its own component. Keeping them
 * apart is what makes the page readable: they interact barely at all, and when
 * they were interleaved in one 700-line route it was impossible to tell that. */
export const MapPage = (): ReactElement => {
  const { t } = useTranslation();
  const gps = useGpsPosition();

  const [uploadOpen, setUploadOpen] = useState<boolean>(false);
  const [pendingAlign, setPendingAlign] = useState<PendingAlignment | null>(null);

  /* Nonces rather than imperative handles: the map view watches them and acts on
   * a change, so "centre again on the same position" still fires. An equality
   * check on the position itself would swallow the second request. */
  const [centerNonce, setCenterNonce] = useState<number>(0);
  const [fitNonce, setFitNonce] = useState<number>(0);
  const fitOverlay = useCallback((): void => setFitNonce((n) => n + 1), []);

  const { opacity, setOpacity, overlayVisible, setOverlayVisible } = useMapPreferences();

  const {
    active,
    extraOverlays,
    persistMap,
    overlayPickerOpen,
    setOverlayPickerOpen,
    availableMaps,
    openOverlayPicker,
    addOverlay,
    removeOverlay,
  } = useActiveMap({ onFitOverlay: fitOverlay });

  const recorder = useTrackRecording({ gps, activeMapName: active?.map.name });

  const onUploaded = async (
    parsed: ParsedGeoPdf,
    fileName: string,
    fileSizeBytes: number,
  ): Promise<void> => {
    /* No georeference means there is no extent to save against — hold it aside
     * for manual alignment rather than writing a map that cannot be placed. */
    if (!parsed.hasGeoref) {
      setPendingAlign({ parsed, fileName, fileSizeBytes });
      return;
    }
    await persistMap(parsed, parsed.bounds, fileName, fileSizeBytes);
  };

  return (
    <div id="MapPage" className="relative flex-1">
      <ClientOnly
        fallback={
          /* The map-area skeleton only: this renders inside the shell, and
             AppMapSkeleton draws its own header, which made the fallback a
             header too tall and clipped its bottom. */
          <div className="absolute inset-0">
            <MapAreaSkeleton />
          </div>
        }
      >
        <div className="absolute inset-0">
          <MainMapView
            active={active}
            extraOverlays={extraOverlays}
            opacity={opacity}
            overlayVisible={overlayVisible}
            gpsPosition={gps.position}
            centerOnMeNonce={centerNonce}
            fitOverlayNonce={fitNonce}
            trackPoints={recorder.trackPoints}
          />
        </div>

        {/* Top-left, clearing Leaflet's zoom control on a phone. */}
        {recorder.recording && (
          <div className="absolute top-3 left-14 z-[1000] sm:top-4 sm:left-4">
            <MapChip tone={MapChipTone.Recording} Icon={Circle} data-testid="recording-chip">
              {t("recording")} · {recorder.trackPoints.length}
            </MapChip>
          </div>
        )}

        <div className="absolute top-3 right-3 z-[1000] sm:top-4 sm:right-4">
          <MapActionRail
            gps={gps}
            hasActiveMap={active !== null}
            hasOverlays={extraOverlays.length > 0}
            overlayVisible={overlayVisible}
            recording={recorder.recording}
            onUpload={(): void => setUploadOpen(true)}
            onToggleGps={(): void => (gps.enabled ? gps.disable() : gps.enable())}
            onCenterOnMe={(): void => setCenterNonce((n) => n + 1)}
            onFitOverlay={fitOverlay}
            onToggleOverlayVisible={(): void => setOverlayVisible((v) => !v)}
            onAddOverlay={(): void => void openOverlayPicker()}
            onToggleRecording={recorder.toggle}
          />
        </div>

        {(active || extraOverlays.length > 0) && (
          <MapOpacityPanel opacity={opacity} onOpacityChange={setOpacity} />
        )}

        <MapInfoStack
          active={active}
          extraOverlays={extraOverlays}
          onRemoveOverlay={removeOverlay}
        />
      </ClientOnly>

      <UploadMapDialog open={uploadOpen} onOpenChange={setUploadOpen} onUploaded={onUploaded} />

      <ManualAlignDialog
        open={pendingAlign !== null}
        onOpenChange={(open): void => {
          if (!open) setPendingAlign(null);
        }}
        parsed={pendingAlign?.parsed ?? null}
        fileName={pendingAlign?.fileName ?? ""}
        /* Start the alignment over the user's own position when there is one —
           a map with no georeference has to be placed by hand, and the place
           they are standing is almost always the right neighbourhood. */
        initialCenter={gps.position ? { lat: gps.position.lat, lon: gps.position.lon } : null}
        onConfirm={(bounds): void => {
          if (!pendingAlign) return;
          const { parsed, fileName, fileSizeBytes } = pendingAlign;
          void persistMap(parsed, bounds, fileName, fileSizeBytes);
          setPendingAlign(null);
        }}
      />

      <OverlayPickerDialog
        open={overlayPickerOpen}
        onOpenChange={setOverlayPickerOpen}
        maps={availableMaps}
        onPick={addOverlay}
      />
    </div>
  );
};
