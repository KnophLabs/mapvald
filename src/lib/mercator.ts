/* Web Mercator (EPSG:3857) projection helpers — the projection Leaflet uses by
 * default. Shared by the GPX route raster (so it lines up exactly under a
 * Leaflet ImageOverlay) and the static OSM-tile thumbnail compositor. */

import type { GeoBounds } from "../types/GeoPdf.types";

export interface LatLng {
  lat: number;
  lon: number;
}

/* Mercator Y in "world radians" (north positive). x is linear in longitude, so
 * no helper is needed for it — only y is non-linear in latitude. Latitude is
 * clamped to the Mercator limit so poles don't blow up to ±Infinity. */
export const mercatorY = (lat: number): number => {
  const clamped = Math.max(Math.min(lat, 85.05112878), -85.05112878);
  const rad = (clamped * Math.PI) / 180;
  return Math.log(Math.tan(Math.PI / 4 + rad / 2));
};

/* Inverse of mercatorY: a "world radians" Mercator-Y back to latitude in degrees.
 * Used to split a map's LatLngBounds into per-tile sub-bounds along the y axis
 * (which is linear in Mercator-Y, not latitude, under a Leaflet ImageOverlay). */
export const invMercatorY = (y: number): number =>
  (2 * Math.atan(Math.exp(y)) - Math.PI / 2) * (180 / Math.PI);

/* Projects a point into pixel coordinates inside a `width`×`height` raster whose
 * extent is exactly `bounds`. Matches how Leaflet stretches an ImageOverlay over
 * a LatLngBounds: x linear in longitude, y linear in Mercator-Y. */
export const projectIntoBounds = (
  lat: number,
  lon: number,
  bounds: GeoBounds,
  width: number,
  height: number,
): { x: number; y: number } => {
  const x = ((lon - bounds.west) / (bounds.east - bounds.west)) * width;
  const yTop = mercatorY(bounds.north);
  const yBot = mercatorY(bounds.south);
  const y = ((yTop - mercatorY(lat)) / (yTop - yBot)) * height;
  return { x, y };
};

/* Aspect ratio (width / height) of a bounds rectangle in Mercator space, so a
 * raster drawn for it isn't horizontally or vertically squashed. */
export const mercatorAspect = (bounds: GeoBounds): number => {
  const xSpan = ((bounds.east - bounds.west) * Math.PI) / 180;
  const ySpan = mercatorY(bounds.north) - mercatorY(bounds.south);
  if (ySpan <= 0) return 1;
  return xSpan / ySpan;
};

/* World pixel coordinate at a given zoom (256-px tiles), per the standard slippy
 * map / Web Mercator tile scheme. Used to choose a zoom and place OSM tiles. */
export const lonToWorldX = (lon: number, zoom: number): number =>
  ((lon + 180) / 360) * 256 * 2 ** zoom;

export const latToWorldY = (lat: number, zoom: number): number => {
  const clamped = Math.max(Math.min(lat, 85.05112878), -85.05112878);
  const rad = (clamped * Math.PI) / 180;
  const y = 0.5 - Math.log(Math.tan(Math.PI / 4 + rad / 2)) / (2 * Math.PI);
  return y * 256 * 2 ** zoom;
};

/* Largest zoom (≤ maxZoom) at which the bounds still fit within maxPx on both
 * axes — i.e. the most detailed basemap that fills the thumbnail. */
export const fitZoom = (bounds: GeoBounds, maxPx: number, maxZoom = 17): number => {
  for (let z = maxZoom; z >= 1; z--) {
    const w = Math.abs(lonToWorldX(bounds.east, z) - lonToWorldX(bounds.west, z));
    const h = Math.abs(latToWorldY(bounds.south, z) - latToWorldY(bounds.north, z));
    if (w <= maxPx && h <= maxPx) return z;
  }
  return 1;
};
