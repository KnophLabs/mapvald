import { useEffect, useRef, type RefObject } from "react";
import type { Map as LeafletMap } from "leaflet";
import type { StoredMap } from "../../../types/GeoPdf.types";
import type { ActiveMapState } from "../MainMapView.types";
import { createSingleOverlay, createTiledOverlay, type OverlayController } from "./tiledOverlay";

interface UseMapOverlaysParams {
  mapRef: RefObject<LeafletMap | null>;
  ready: boolean;
  active: ActiveMapState | null;
  extraOverlays: ActiveMapState[] | undefined;
  /* Effective opacity (0 when overlays are toggled off). */
  opacity: number;
  fitOverlayNonce: number;
}

type LeafletModule = typeof import("leaflet");

/* Builds the right overlay for a map: a tiled overlay (viewport-culled, crisp)
 * when the map has tiles, else the legacy single stretched image. */
const buildOverlay = (
  L: LeafletModule,
  map: LeafletMap,
  sm: StoredMap,
  imageObjectUrl: string | null,
  opacity: number,
): OverlayController | null => {
  if (sm.tiles && sm.tiles.tiles.length > 0) {
    return createTiledOverlay(L, map, sm.tiles, sm.thumbnail, sm.bounds, { opacity });
  }
  if (imageObjectUrl) {
    return createSingleOverlay(L, map, imageObjectUrl, sm.bounds, { opacity });
  }
  return null;
};

/* Renders the active GeoPDF overlay plus any Pro extra overlays, keeps their
 * opacity in sync, and re-fits the view to the active overlay on demand. */
export const useMapOverlays = ({
  mapRef,
  ready,
  active,
  extraOverlays,
  opacity,
  fitOverlayNonce,
}: UseMapOverlaysParams): void => {
  const overlayRef = useRef<OverlayController | null>(null);
  const extraOverlayRefs = useRef<OverlayController[]>([]);

  /* Active overlay. opacity is intentionally excluded from deps — synced by the
   * dedicated opacity effect below, so dragging the slider doesn't recreate it. */
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    let cancelled = false;
    void (async (): Promise<void> => {
      const L = await import("leaflet");
      if (cancelled || !mapRef.current) return;
      if (overlayRef.current) {
        overlayRef.current.remove();
        overlayRef.current = null;
      }
      if (!active) return;
      const ov = buildOverlay(L, map, active.map, active.imageObjectUrl, opacity);
      overlayRef.current = ov;
      if (ov) map.fitBounds(ov.getBounds(), { padding: [24, 24] });
    })();
    return (): void => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [active, ready]);

  /* Extra overlays (Pro multi-overlay). opacity excluded for the same reason. */
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    let cancelled = false;
    void (async (): Promise<void> => {
      const L = await import("leaflet");
      if (cancelled || !mapRef.current) return;
      for (const o of extraOverlayRefs.current) o.remove();
      extraOverlayRefs.current = [];
      for (const e of extraOverlays ?? []) {
        const ov = buildOverlay(L, map, e.map, e.imageObjectUrl, opacity);
        if (ov) extraOverlayRefs.current.push(ov);
      }
    })();
    return (): void => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [extraOverlays, ready]);

  /* Keep every overlay's opacity in sync without recreating them. */
  useEffect(() => {
    if (overlayRef.current) overlayRef.current.setOpacity(opacity);
    for (const o of extraOverlayRefs.current) o.setOpacity(opacity);
  }, [opacity]);

  /* Re-fit the view to the active overlay when asked. */
  useEffect(() => {
    if (!fitOverlayNonce) return;
    const map = mapRef.current;
    const ov = overlayRef.current;
    if (!map || !ov) return;
    map.fitBounds(ov.getBounds(), { padding: [24, 24] });
  }, [fitOverlayNonce, mapRef]);
};
