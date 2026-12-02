import { useEffect, useRef, type RefObject } from "react";
import { useTranslation } from "react-i18next";
import type { Map as LeafletMap, LayerGroup, Marker } from "leaflet";
import type { GpsPosition } from "../../../hooks/useGpsPosition";

interface UseGpsMarkerParams {
  mapRef: RefObject<LeafletMap | null>;
  gpsLayerRef: RefObject<LayerGroup | null>;
  gpsPosition: GpsPosition | null;
}

/* Escape a string before interpolating it into an HTML attribute value, so a
 * translation containing " / & / < / > can't break the markup. */
const escapeHtml = (value: string): string =>
  value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

/* Draws (and moves) the pulsing "you are here" marker on the GPS layer. */
export const useGpsMarker = ({ mapRef, gpsLayerRef, gpsPosition }: UseGpsMarkerParams): void => {
  const { t } = useTranslation();
  const gpsMarkerRef = useRef<Marker | null>(null);

  useEffect(() => {
    const map = mapRef.current;
    const layer = gpsLayerRef.current;
    if (!map || !layer) return;
    let cancelled = false;
    void (async (): Promise<void> => {
      const L = await import("leaflet");
      if (cancelled || !mapRef.current || !gpsLayerRef.current) return;
      if (!gpsPosition) {
        if (gpsMarkerRef.current) {
          gpsMarkerRef.current.remove();
          gpsMarkerRef.current = null;
        }
        return;
      }
      const latlng: [number, number] = [gpsPosition.lat, gpsPosition.lon];
      if (!gpsMarkerRef.current) {
        const icon = L.divIcon({
          className: "",
          html: `<div class="mapvald-gps-dot" aria-label="${escapeHtml(t("yourLocation"))}"></div>`,
          iconSize: [18, 18],
          iconAnchor: [9, 9],
        });
        gpsMarkerRef.current = L.marker(latlng, { icon, keyboard: false }).addTo(
          gpsLayerRef.current,
        );
      } else {
        gpsMarkerRef.current.setLatLng(latlng);
      }
    })();
    return (): void => {
      cancelled = true;
    };
  }, [gpsPosition, mapRef, gpsLayerRef, t]);
};
