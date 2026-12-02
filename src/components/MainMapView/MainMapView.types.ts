import type { StoredMap } from "../../types/GeoPdf.types";
import type { GpsPosition } from "../../hooks/useGpsPosition";

export interface ActiveMapState {
  map: StoredMap;
  /* Object URL for the single-raster overlay. `null` for tiled maps, whose
   * TiledOverlay manager creates/revokes a URL per visible tile instead. */
  imageObjectUrl: string | null;
}

export interface MainMapViewProps {
  active: ActiveMapState | null;
  opacity: number;
  gpsPosition: GpsPosition | null;
  centerOnMeNonce: number;
  fitOverlayNonce: number;
  /* Pro: additional overlays rendered on top of `active`. */
  extraOverlays?: ActiveMapState[];
  /* Pro: recorded GPX track points to draw as a polyline. */
  trackPoints?: Array<{ lat: number; lon: number }>;
  /* When false, all overlays render at opacity 0 (kept mounted for instant toggle). */
  overlayVisible?: boolean;
}
