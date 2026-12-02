import { useEffect, type RefObject } from "react";
import type { Map as LeafletMap } from "leaflet";
import type { GpsPosition } from "../../../hooks/useGpsPosition";

interface UseCenterOnMeParams {
  mapRef: RefObject<LeafletMap | null>;
  gpsPosition: GpsPosition | null;
  centerOnMeNonce: number;
}

/* Recenters (and zooms in) on the GPS position when the nonce changes. */
export const useCenterOnMe = ({
  mapRef,
  gpsPosition,
  centerOnMeNonce,
}: UseCenterOnMeParams): void => {
  useEffect(() => {
    if (!centerOnMeNonce || !gpsPosition || !mapRef.current) return;
    mapRef.current.setView(
      [gpsPosition.lat, gpsPosition.lon],
      Math.max(mapRef.current.getZoom(), 15),
    );
  }, [centerOnMeNonce, gpsPosition, mapRef]);
};
