import type { GpsPosition } from "../hooks/useGpsPosition";

export interface GpxPoint {
  lat: number;
  lon: number;
  ele?: number | null;
  time: number; /* epoch ms */
}

export const positionToGpxPoint = (p: GpsPosition): GpxPoint => ({
  lat: p.lat,
  lon: p.lon,
  ele: null,
  time: p.timestamp || Date.now(),
});

const esc = (s: string): string =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

export const buildGpx = (name: string, points: GpxPoint[]): string => {
  const trkpts = points
    .map((p) => {
      const eleTag = p.ele != null ? `<ele>${p.ele.toFixed(1)}</ele>` : "";
      const t = new Date(p.time).toISOString();
      return `<trkpt lat="${p.lat}" lon="${p.lon}">${eleTag}<time>${t}</time></trkpt>`;
    })
    .join("");
  return `<?xml version="1.0" encoding="UTF-8"?>
<gpx version="1.1" creator="Mapvald" xmlns="http://www.topografix.com/GPX/1/1">
  <trk><name>${esc(name)}</name><trkseg>${trkpts}</trkseg></trk>
</gpx>`;
};

export const downloadGpx = (name: string, points: GpxPoint[]): void => {
  const xml = buildGpx(name, points);
  const blob = new Blob([xml], { type: "application/gpx+xml" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `${name.replace(/[^a-z0-9-_]+/gi, "_")}.gpx`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 0);
};
