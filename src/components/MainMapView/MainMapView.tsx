import { type ReactElement } from "react";
import type { MainMapViewProps } from "./MainMapView.types";
import { useLeafletMap } from "./hooks/useLeafletMap";
import { useMapOverlays } from "./hooks/useMapOverlays";
import { useGpsMarker } from "./hooks/useGpsMarker";
import { useTrackLine } from "./hooks/useTrackLine";
import { useCenterOnMe } from "./hooks/useCenterOnMe";

/* Georeferenced-PDF map view. A thin orchestrator: it owns the Leaflet map via
 * useLeafletMap and delegates each concern (overlays, GPS marker, GPX track,
 * recenter) to a focused hook. All Leaflet work is browser-only / dynamically
 * imported inside those hooks. */
export const MainMapView = ({
  active,
  opacity,
  gpsPosition,
  centerOnMeNonce,
  fitOverlayNonce,
  extraOverlays,
  trackPoints,
  overlayVisible = true,
}: MainMapViewProps): ReactElement => {
  const { containerRef, mapRef, gpsLayerRef, ready } = useLeafletMap();
  const effectiveOpacity = overlayVisible ? opacity : 0;

  useMapOverlays({
    mapRef,
    ready,
    active,
    extraOverlays,
    opacity: effectiveOpacity,
    fitOverlayNonce,
  });
  useGpsMarker({ mapRef, gpsLayerRef, gpsPosition });
  useTrackLine({ mapRef, ready, trackPoints });
  useCenterOnMe({ mapRef, gpsPosition, centerOnMeNonce });

  return <div ref={containerRef} id="MainMapView" className="h-full w-full" />;
};
