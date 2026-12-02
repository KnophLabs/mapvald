import { useEffect, useRef, useState, type RefObject } from "react";
import type { Map as LeafletMap, LayerGroup } from "leaflet";

const DEFAULT_CENTER: [number, number] = [60.0, 9.0]; /* Roughly central Norway */
const DEFAULT_ZOOM = 5;

export interface LeafletMapHandles {
  containerRef: RefObject<HTMLDivElement | null>;
  mapRef: RefObject<LeafletMap | null>;
  gpsLayerRef: RefObject<LayerGroup | null>;
  ready: boolean;
}

/* Creates the Leaflet map + OSM base layer + a GPS layer-group, once on mount,
 * and tears it down on unmount. Leaflet is browser-only, so it's dynamically
 * imported inside the effect (SSR never loads it). */
export const useLeafletMap = (): LeafletMapHandles => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<LeafletMap | null>(null);
  const gpsLayerRef = useRef<LayerGroup | null>(null);
  const [ready, setReady] = useState<boolean>(false);

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;
    let cancelled = false;
    void (async (): Promise<void> => {
      const L = await import("leaflet");
      await import("leaflet/dist/leaflet.css");
      if (cancelled || !containerRef.current) return;

      const map = L.map(containerRef.current, {
        zoomControl: true,
        attributionControl: true,
      }).setView(DEFAULT_CENTER, DEFAULT_ZOOM);

      L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
        attribution: "© OpenStreetMap contributors",
        maxZoom: 19,
      }).addTo(map);

      mapRef.current = map;
      gpsLayerRef.current = L.layerGroup().addTo(map);
      setReady(true);
    })();

    return (): void => {
      cancelled = true;
      if (mapRef.current) {
        mapRef.current.remove();
        mapRef.current = null;
      }
      setReady(false);
    };
  }, []);

  return { containerRef, mapRef, gpsLayerRef, ready };
};
