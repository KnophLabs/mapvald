import proj4 from "proj4";
import type { GeoBounds } from "../types/GeoPdf.types";
import { mercatorY, invMercatorY } from "./mercator";

/* Convert UTM zone string like "UTM zone 32N" or EPSG codes to proj4 defs */
const KNOWN_PROJECTIONS: Record<string, string> = {
  "EPSG:4326": "+proj=longlat +datum=WGS84 +no_defs",
  "EPSG:3857":
    "+proj=merc +a=6378137 +b=6378137 +lat_ts=0 +lon_0=0 +x_0=0 +y_0=0 +k=1 +units=m +nadgrids=@null +wktext +no_defs",
};

export const utmDefFromZone = (zone: number, isNorth: boolean): string =>
  `+proj=utm +zone=${zone} ${isNorth ? "+north" : "+south"} +datum=WGS84 +units=m +no_defs`;

export const resolveProjection = (descriptor: string): string | null => {
  const trimmed = descriptor.trim();
  if (KNOWN_PROJECTIONS[trimmed]) return KNOWN_PROJECTIONS[trimmed];

  /* Match "UTM zone 32N" / "UTM 32N" patterns */
  const utmMatch = trimmed.match(/UTM[^0-9]*([0-9]{1,2})\s*([NS])/i);
  if (utmMatch) {
    const zone = parseInt(utmMatch[1], 10);
    const isNorth = utmMatch[2].toUpperCase() === "N";
    return utmDefFromZone(zone, isNorth);
  }

  /* EPSG:XXXXX form we don't have prebuilt: bail */
  return null;
};

export const projectedCornerToLatLon = (
  x: number,
  y: number,
  fromDef: string,
): { lat: number; lon: number } => {
  const [lon, lat] = proj4(fromDef, KNOWN_PROJECTIONS["EPSG:4326"], [x, y]) as [number, number];
  return { lat, lon };
};

export const boundsFromCorners = (corners: Array<{ lat: number; lon: number }>): GeoBounds => {
  const lats = corners.map((c) => c.lat);
  const lons = corners.map((c) => c.lon);
  return {
    north: Math.max(...lats),
    south: Math.min(...lats),
    east: Math.max(...lons),
    west: Math.min(...lons),
  };
};

export const isPlausibleBounds = (b: GeoBounds): boolean => {
  if (!Number.isFinite(b.north) || !Number.isFinite(b.south)) return false;
  if (!Number.isFinite(b.east) || !Number.isFinite(b.west)) return false;
  if (b.north <= b.south || b.east <= b.west) return false;
  if (b.north > 90 || b.south < -90) return false;
  if (b.east > 180 || b.west < -180) return false;
  return true;
};

/* --------------------------------------------------------------------------
 * Page space → geography
 *
 * A GeoPDF's GPTS corners are the corners of the VIEWPORT's BBox (located by the
 * LPTS fractions) — NOT the corners of the page. Those coincide only when the
 * map frame happens to fill the page exactly. When the page is a crop of a taller
 * frame (BBox extends past the page) or carries a collar, stretching the rendered
 * page across the raw GPTS extent misplaces the entire map. So instead of reading
 * an extent, we recover the affine page→geo mapping and evaluate it over the
 * rectangle pdf.js actually rasterises (the page's view box).
 *
 * The fit is affine in (x, mercatorY) rather than (x, lat) because these PDFs are
 * projected in Web Mercator — the same projection Leaflet stretches an
 * ImageOverlay in, so a Mercator-linear mapping is exact end to end.
 * -------------------------------------------------------------------------- */

/* A rectangle in PDF default user space, normalised to [x0, y0, x1, y1] with
 * x0 < x1 and y0 < y1 (y up, per PDF convention). */
export type PdfRect = readonly [number, number, number, number];

export interface GeoTransform {
  /* lon = lonPerX·x + lon0 */
  lonPerX: number;
  lon0: number;
  /* mercatorY = mercYPerY·y + mercY0, both in "world radians" (see mercator.ts) */
  mercYPerY: number;
  mercY0: number;
}

/* One GPTS point paired with its location in PDF user space. */
export interface GeoCorner {
  x: number;
  y: number;
  lat: number;
  lon: number;
}

export const normaliseRect = (n: number[]): PdfRect | null => {
  if (n.length !== 4 || n.some((v) => !Number.isFinite(v))) return null;
  const rect: PdfRect = [
    Math.min(n[0], n[2]),
    Math.min(n[1], n[3]),
    Math.max(n[0], n[2]),
    Math.max(n[1], n[3]),
  ];
  if (rect[2] - rect[0] <= 0 || rect[3] - rect[1] <= 0) return null;
  return rect;
};

/* Ordinary least squares for `values ≈ slope·coords + intercept`. */
const fitLine = (
  coords: number[],
  values: number[],
): { slope: number; intercept: number } | null => {
  const n = coords.length;
  if (n < 2) return null;
  const meanC = coords.reduce((a, b) => a + b, 0) / n;
  const meanV = values.reduce((a, b) => a + b, 0) / n;
  let num = 0;
  let den = 0;
  for (let i = 0; i < n; i++) {
    num += (coords[i] - meanC) * (values[i] - meanV);
    den += (coords[i] - meanC) ** 2;
  }
  if (den === 0) return null;
  const slope = num / den;
  return { slope, intercept: meanV - slope * meanC };
};

const maxResidual = (
  coords: number[],
  values: number[],
  fit: { slope: number; intercept: number },
): number =>
  coords.reduce(
    (worst, c, i) => Math.max(worst, Math.abs(fit.slope * c + fit.intercept - values[i])),
    0,
  );

/* Fits the affine page→geo mapping from georeferenced corners.
 *
 * Returns null when the corners aren't an axis-aligned, north-up rectangle. Such
 * a map (rotated or skewed) can't be represented by a Leaflet ImageOverlay at
 * all, so callers fall back rather than place a silently-wrong overlay. */
export const fitGeoTransform = (corners: GeoCorner[]): GeoTransform | null => {
  if (corners.length < 3) return null;
  if (corners.some((c) => !Number.isFinite(c.x) || !Number.isFinite(c.y))) return null;
  if (corners.some((c) => Math.abs(c.lat) > 90 || Math.abs(c.lon) > 180)) return null;

  const xs = corners.map((c) => c.x);
  const ys = corners.map((c) => c.y);
  const lons = corners.map((c) => c.lon);
  const mercs = corners.map((c) => mercatorY(c.lat));

  const fx = fitLine(xs, lons);
  const fy = fitLine(ys, mercs);
  if (!fx || !fy || fx.slope === 0 || fy.slope === 0) return null;

  const lonSpan = Math.max(...lons) - Math.min(...lons);
  const mercSpan = Math.max(...mercs) - Math.min(...mercs);
  if (lonSpan <= 0 || mercSpan <= 0) return null;

  /* A non-trivial residual means longitude doesn't depend on x alone (or
   * Mercator-Y on y alone) — i.e. the map isn't axis-aligned. */
  if (maxResidual(xs, lons, fx) > lonSpan * 1e-3) return null;
  if (maxResidual(ys, mercs, fy) > mercSpan * 1e-3) return null;

  return { lonPerX: fx.slope, lon0: fx.intercept, mercYPerY: fy.slope, mercY0: fy.intercept };
};

/* Geographic extent of a page-space rectangle under `t`. Deliberately
 * extrapolates when the rectangle reaches outside the georeferenced quad, which
 * is exactly what a page cropped out of a larger map frame needs. */
export const boundsForView = (t: GeoTransform, view: PdfRect): GeoBounds => {
  const [x0, y0, x1, y1] = view;
  const lonA = t.lonPerX * x0 + t.lon0;
  const lonB = t.lonPerX * x1 + t.lon0;
  const latA = invMercatorY(t.mercYPerY * y0 + t.mercY0);
  const latB = invMercatorY(t.mercYPerY * y1 + t.mercY0);
  return {
    west: Math.min(lonA, lonB),
    east: Math.max(lonA, lonB),
    south: Math.min(latA, latB),
    north: Math.max(latA, latB),
  };
};

/* Corners of an axis-aligned, north-up map that fills `rect` exactly.
 *
 * This is the fallback for GeoPDFs that give GPTS but no LPTS (the spec's default
 * is that the GPTS quad IS the BBox) and for legacy LGIDict maps. Pairing by
 * min/max rather than by index makes it independent of GPTS corner ordering. */
export const cornersFromExtent = (
  rect: PdfRect,
  gpts: Array<{ lat: number; lon: number }>,
): GeoCorner[] => {
  const [x0, y0, x1, y1] = rect;
  const lats = gpts.map((p) => p.lat);
  const lons = gpts.map((p) => p.lon);
  const north = Math.max(...lats);
  const south = Math.min(...lats);
  const east = Math.max(...lons);
  const west = Math.min(...lons);
  return [
    { x: x0, y: y1, lat: north, lon: west },
    { x: x1, y: y1, lat: north, lon: east },
    { x: x0, y: y0, lat: south, lon: west },
    { x: x1, y: y0, lat: south, lon: east },
  ];
};

/* Pairs each GPTS point with the page-space location its LPTS fraction names.
 *
 * LPTS are fractions of `bbox`, in the same order as GPTS. Returns null unless
 * the two arrays correspond, so a malformed pair falls back to the extent path. */
export const cornersFromLpts = (
  bbox: PdfRect,
  lpts: number[],
  gpts: Array<{ lat: number; lon: number }>,
): GeoCorner[] | null => {
  if (lpts.length !== gpts.length * 2) return null;
  if (lpts.some((v) => !Number.isFinite(v))) return null;
  const bw = bbox[2] - bbox[0];
  const bh = bbox[3] - bbox[1];
  return gpts.map((p, i) => ({
    x: bbox[0] + lpts[i * 2] * bw,
    y: bbox[1] + lpts[i * 2 + 1] * bh,
    lat: p.lat,
    lon: p.lon,
  }));
};
