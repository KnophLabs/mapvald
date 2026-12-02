import type { ParsedGeoPdf, GeoBounds } from "../types/GeoPdf.types";
import type { ParseProgress } from "./geoPdfParser";
import { UploadError } from "./uploadErrors";
import {
  type LatLng,
  projectIntoBounds,
  mercatorAspect,
  lonToWorldX,
  latToWorldY,
  fitZoom,
} from "./mercator";

/* GPX import: parse a track/route file, rasterize the route into a transparent
 * overlay (so it sits over the live basemap exactly like a PDF overlay), and
 * build a thumbnail from a static OpenStreetMap composite with the route on top
 * — falling back to a route-on-paper thumbnail when tiles can't be fetched
 * (offline / CORS). Produces the same ParsedGeoPdf shape as the PDF path, so all
 * downstream storage / cloud-sync / overlay code is unchanged. */

interface GpxData {
  segments: LatLng[][];
  waypoints: LatLng[];
  name?: string;
}

/* Route styling (cartographic casing + core, matching the app's palette). */
const ROUTE_CORE = "#225335"; /* brand green */
const ROUTE_CASING = "rgba(255,255,255,0.9)";
const START_FILL = "#d4a24e"; /* gold */
const END_FILL = "#225335";
const PAPER_BG = "#f1efe2"; /* cream */
const TILE_BG = "#e8e4d8";

const isFiniteCoord = (lat: number, lon: number): boolean =>
  Number.isFinite(lat) && Number.isFinite(lon) && Math.abs(lat) <= 90 && Math.abs(lon) <= 180;

const toLatLng = (el: Element): LatLng | null => {
  const lat = parseFloat(el.getAttribute("lat") ?? "");
  const lon = parseFloat(el.getAttribute("lon") ?? "");
  return isFiniteCoord(lat, lon) ? { lat, lon } : null;
};

const collectPoints = (parent: Element | Document, tag: string): LatLng[] => {
  const out: LatLng[] = [];
  const nodes = parent.getElementsByTagName(tag);
  for (let i = 0; i < nodes.length; i++) {
    const p = toLatLng(nodes[i]);
    if (p) out.push(p);
  }
  return out;
};

/* Pure GPX-XML → points. Uses getElementsByTagName (namespace-agnostic) so it
 * handles the GPX default-namespace document without selector quirks. Throws
 * UploadError("no_track") when there's nothing to draw. */
export const parseGpxDocument = (xml: string): GpxData => {
  const doc = new DOMParser().parseFromString(xml, "application/xml");
  if (doc.getElementsByTagName("parsererror").length > 0) {
    throw new UploadError("no_track", "GPX could not be parsed");
  }

  const segments: LatLng[][] = [];
  const trksegs = doc.getElementsByTagName("trkseg");
  for (let i = 0; i < trksegs.length; i++) {
    const pts = collectPoints(trksegs[i], "trkpt");
    if (pts.length > 0) segments.push(pts);
  }
  const rtes = doc.getElementsByTagName("rte");
  for (let i = 0; i < rtes.length; i++) {
    const pts = collectPoints(rtes[i], "rtept");
    if (pts.length > 0) segments.push(pts);
  }
  const waypoints = collectPoints(doc, "wpt");

  if (segments.length === 0 && waypoints.length === 0) {
    throw new UploadError("no_track", "GPX has no track, route, or waypoints");
  }

  const nameEl =
    doc.querySelector("metadata > name") ??
    doc.querySelector("trk > name") ??
    doc.querySelector("rte > name");
  const name = nameEl?.textContent?.trim() || undefined;

  return { segments, waypoints, name };
};

/* Bounding box of all points, padded so the route isn't flush to the edge.
 * Degenerate extents (a single point / a straight N-S or E-W line) get a small
 * minimum span so the raster has area. */
export const boundsFromLatLngs = (points: LatLng[], padFraction = 0.12): GeoBounds => {
  const lats = points.map((p) => p.lat);
  const lons = points.map((p) => p.lon);
  let north = Math.max(...lats);
  let south = Math.min(...lats);
  let east = Math.max(...lons);
  let west = Math.min(...lons);

  const MIN_SPAN = 0.004; /* ~400 m, so a tiny track still has a sensible box */
  const latPad = Math.max((north - south) * padFraction, MIN_SPAN);
  const lonPad = Math.max((east - west) * padFraction, MIN_SPAN);
  north = Math.min(north + latPad, 85);
  south = Math.max(south - latPad, -85);
  east = Math.min(east + lonPad, 180);
  west = Math.max(west - lonPad, -180);
  return { north, south, east, west };
};

const createCanvas = (
  w: number,
  h: number,
): { canvas: HTMLCanvasElement; ctx: CanvasRenderingContext2D } => {
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(w));
  canvas.height = Math.max(1, Math.round(h));
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new UploadError("render_failed", "No 2d context");
  return { canvas, ctx };
};

const canvasToBlob = (canvas: HTMLCanvasElement, type: string, quality?: number): Promise<Blob> =>
  new Promise((resolve, reject) => {
    canvas.toBlob(
      (b) => (b ? resolve(b) : reject(new UploadError("decode_failed", "Failed to encode route"))),
      type,
      quality,
    );
  });

const dot = (
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number,
  fill: string,
): void => {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.lineWidth = Math.max(r * 0.4, 1);
  ctx.strokeStyle = "#ffffff";
  ctx.stroke();
};

type Project = (lat: number, lon: number) => { x: number; y: number };

/* Draws the route: white casing under a coloured core, with start/end and
 * waypoint markers. `lineWidth` is the core width; the casing is wider. */
const drawRoute = (
  ctx: CanvasRenderingContext2D,
  data: GpxData,
  project: Project,
  lineWidth: number,
): void => {
  ctx.lineJoin = "round";
  ctx.lineCap = "round";

  const strokeSegments = (width: number, color: string): void => {
    ctx.lineWidth = width;
    ctx.strokeStyle = color;
    for (const seg of data.segments) {
      if (seg.length === 0) continue;
      ctx.beginPath();
      seg.forEach((p, i) => {
        const { x, y } = project(p.lat, p.lon);
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      });
      ctx.stroke();
    }
  };

  strokeSegments(lineWidth + Math.max(lineWidth * 1.4, 4), ROUTE_CASING);
  strokeSegments(lineWidth, ROUTE_CORE);

  const markerR = Math.max(lineWidth * 1.8, 5);
  for (const p of data.waypoints) {
    const { x, y } = project(p.lat, p.lon);
    dot(ctx, x, y, markerR * 0.8, START_FILL);
  }
  const first = data.segments[0]?.[0];
  const lastSeg = data.segments[data.segments.length - 1];
  const last = lastSeg?.[lastSeg.length - 1];
  if (first) {
    const { x, y } = project(first.lat, first.lon);
    dot(ctx, x, y, markerR, START_FILL);
  }
  if (last) {
    const { x, y } = project(last.lat, last.lon);
    dot(ctx, x, y, markerR, END_FILL);
  }
};

interface Raster {
  blob: Blob;
  width: number;
  height: number;
}

/* Transparent route overlay, Mercator-projected to line up under an ImageOverlay. */
const renderRouteOverlay = async (data: GpxData, bounds: GeoBounds): Promise<Raster> => {
  const aspect = mercatorAspect(bounds);
  const long = 1280;
  const width = aspect >= 1 ? long : Math.max(16, Math.round(long * aspect));
  const height = aspect >= 1 ? Math.max(16, Math.round(long / aspect)) : long;
  const { canvas, ctx } = createCanvas(width, height);
  const lineWidth = Math.max(Math.round(long / 220), 3);
  drawRoute(ctx, data, (lat, lon) => projectIntoBounds(lat, lon, bounds, width, height), lineWidth);
  const blob = await canvasToBlob(canvas, "image/png");
  return { blob, width, height };
};

const loadTile = (url: string, timeoutMs: number): Promise<HTMLImageElement> =>
  new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    const timer = setTimeout(() => reject(new Error("tile timeout")), timeoutMs);
    img.onload = (): void => {
      clearTimeout(timer);
      resolve(img);
    };
    img.onerror = (): void => {
      clearTimeout(timer);
      reject(new Error("tile error"));
    };
    img.src = url;
  });

const SUBDOMAINS = ["a", "b", "c"];

/* Static OSM basemap composite with the route drawn on top. Throws if not a
 * single tile could be fetched (offline / blocked), so the caller can fall back. */
const renderBasemapThumbnail = async (data: GpxData, bounds: GeoBounds): Promise<Blob> => {
  const MAX_PX = 1024;
  const z = fitZoom(bounds, MAX_PX);
  const x0 = lonToWorldX(bounds.west, z);
  const x1 = lonToWorldX(bounds.east, z);
  const y0 = latToWorldY(bounds.north, z);
  const y1 = latToWorldY(bounds.south, z);
  const width = Math.max(1, Math.ceil(x1 - x0));
  const height = Math.max(1, Math.ceil(y1 - y0));
  const { canvas, ctx } = createCanvas(width, height);
  ctx.fillStyle = TILE_BG;
  ctx.fillRect(0, 0, width, height);

  const txMin = Math.floor(x0 / 256);
  const txMax = Math.floor((x1 - 1) / 256);
  const tyMin = Math.floor(y0 / 256);
  const tyMax = Math.floor((y1 - 1) / 256);
  const span = 2 ** z;

  const jobs: Promise<void>[] = [];
  let sub = 0;
  let loaded = 0;
  for (let tx = txMin; tx <= txMax; tx++) {
    for (let ty = tyMin; ty <= tyMax; ty++) {
      if (ty < 0 || ty >= span) continue;
      const wrappedX = ((tx % span) + span) % span;
      const url = `https://${SUBDOMAINS[sub++ % SUBDOMAINS.length]}.tile.openstreetmap.org/${z}/${wrappedX}/${ty}.png`;
      const dx = tx * 256 - x0;
      const dy = ty * 256 - y0;
      jobs.push(
        loadTile(url, 8000).then((img) => {
          ctx.drawImage(img, dx, dy);
          loaded++;
        }),
      );
    }
  }
  await Promise.allSettled(jobs);
  if (loaded === 0) throw new UploadError("render_failed", "No basemap tiles loaded");

  const lineWidth = Math.max(Math.round(width / 200), 3);
  drawRoute(
    ctx,
    data,
    (lat, lon) => ({ x: lonToWorldX(lon, z) - x0, y: latToWorldY(lat, z) - y0 }),
    lineWidth,
  );
  return canvasToBlob(canvas, "image/jpeg", 0.85);
};

/* Offline fallback: the route on a tinted "paper" card (no basemap). */
const renderPaperThumbnail = async (data: GpxData, bounds: GeoBounds): Promise<Blob> => {
  const aspect = mercatorAspect(bounds);
  const long = 1024;
  const width = aspect >= 1 ? long : Math.max(16, Math.round(long * aspect));
  const height = aspect >= 1 ? Math.max(16, Math.round(long / aspect)) : long;
  const { canvas, ctx } = createCanvas(width, height);
  ctx.fillStyle = PAPER_BG;
  ctx.fillRect(0, 0, width, height);
  const lineWidth = Math.max(Math.round(long / 200), 3);
  drawRoute(ctx, data, (lat, lon) => projectIntoBounds(lat, lon, bounds, width, height), lineWidth);
  return canvasToBlob(canvas, "image/jpeg", 0.9);
};

export const parseGpx = async (
  file: File,
  onProgress?: (p: ParseProgress) => void,
): Promise<ParsedGeoPdf> => {
  /* Same contract as the GeoPDF parser: every step here reports a waypoint on
   * entry and then does work of unknown length, so none of them is measurable.
   * Only completion is a real 100. See ParseProgress.measurable. */
  const report = (pct: number, key: ParseProgress["key"], measurable = false): void =>
    onProgress?.({ pct, key, measurable });

  report(5, "reading");
  const text = await file.text();
  const data = parseGpxDocument(text);
  const allPoints = [...data.segments.flat(), ...data.waypoints];
  const bounds = boundsFromLatLngs(allPoints);

  report(45, "route");
  const overlay = await renderRouteOverlay(data, bounds);

  report(70, "basemap");
  let thumbnail: Blob;
  try {
    thumbnail = await renderBasemapThumbnail(data, bounds);
  } catch {
    /* Offline / tiles blocked — a plainer route-on-paper card still works. */
    thumbnail = await renderPaperThumbnail(data, bounds);
  }

  report(100, "done", true);
  return {
    blob: overlay.blob,
    thumbnail,
    bounds,
    hasGeoref: true /* GPX always carries coordinates — no manual align needed */,
    widthPx: overlay.width,
    heightPx: overlay.height,
  };
};
