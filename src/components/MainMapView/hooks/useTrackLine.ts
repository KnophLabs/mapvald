import { useEffect, useRef, type RefObject } from "react";
import type { Map as LeafletMap, Polyline } from "leaflet";

interface UseTrackLineParams {
  mapRef: RefObject<LeafletMap | null>;
  ready: boolean;
  trackPoints: Array<{ lat: number; lon: number }> | undefined;
}

/* The recording red, read from the theme rather than hardcoded.
 *
 * Leaflet paints onto a canvas and needs a resolved colour string, so the token
 * has to be read at draw time instead of set as a class. --destructive differs
 * between the themes on purpose — the light-theme red is too dark to read
 * against --map-canvas once that goes to a deep green-black. */
const trackColour = (): string => {
  if (typeof window === "undefined") return "#ef4444";
  const token = getComputedStyle(document.documentElement).getPropertyValue("--destructive").trim();
  return token !== "" ? token : "#ef4444";
};

/* Draws the recorded GPX track as a polyline (Pro). */
export const useTrackLine = ({ mapRef, ready, trackPoints }: UseTrackLineParams): void => {
  const trackLineRef = useRef<Polyline | null>(null);

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    let cancelled = false;
    void (async (): Promise<void> => {
      const L = await import("leaflet");
      if (cancelled || !mapRef.current) return;
      if (trackLineRef.current) {
        trackLineRef.current.remove();
        trackLineRef.current = null;
      }
      if (!trackPoints || trackPoints.length < 2) return;
      const latlngs = trackPoints.map((p): [number, number] => [p.lat, p.lon]);
      trackLineRef.current = L.polyline(latlngs, {
        color: trackColour(),
        weight: 4,
        opacity: 0.85,
      }).addTo(map);
    })();
    return (): void => {
      cancelled = true;
    };
  }, [trackPoints, ready, mapRef]);
};
