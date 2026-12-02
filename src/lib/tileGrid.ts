/* Pure geometry for the single-zoom tiled overlay. Kept free of pdf.js / DOM so
 * it's unit-testable in isolation: it computes which pixel rectangles the tiles
 * cover, each tile's geographic sub-bounds, and the render scale that keeps the
 * tile count and total pixel area within budget. */

import type { GeoBounds, TileGrid } from "../types/GeoPdf.types";
import { mercatorY, invMercatorY } from "./mercator";

/* Tile edge length in device pixels. 1024 keeps each tile-canvas to ~4 MB
 * (1024²×4), trivially survivable on phones, while producing far fewer tiles
 * (and object URLs / IndexedDB entries) than a 512 grid. */
export const DEFAULT_TILE_SIZE = 1024;

export interface TileRect {
  row: number;
  col: number;
  x: number;
  y: number;
  widthPx: number;
  heightPx: number;
}

export const gridDimensions = (
  fullWidthPx: number,
  fullHeightPx: number,
  tileSize: number,
): { cols: number; rows: number } => ({
  cols: Math.max(1, Math.ceil(fullWidthPx / tileSize)),
  rows: Math.max(1, Math.ceil(fullHeightPx / tileSize)),
});

/* The grid of tile rectangles covering a fullWidthPx×fullHeightPx raster in
 * tileSize cells. Edge tiles are clamped to the raster, so the last column/row
 * can be smaller than tileSize. Guarantees full coverage with no gaps/overlaps. */
export const tileRects = (
  fullWidthPx: number,
  fullHeightPx: number,
  tileSize: number,
): TileRect[] => {
  const { cols, rows } = gridDimensions(fullWidthPx, fullHeightPx, tileSize);
  const rects: TileRect[] = [];
  for (let row = 0; row < rows; row++) {
    const y = row * tileSize;
    const heightPx = Math.min(tileSize, fullHeightPx - y);
    for (let col = 0; col < cols; col++) {
      const x = col * tileSize;
      const widthPx = Math.min(tileSize, fullWidthPx - x);
      rects.push({ row, col, x, y, widthPx, heightPx });
    }
  }
  return rects;
};

/* Geographic extent of the pixel rectangle [x, x+widthPx) × [y, y+heightPx)
 * inside a fullWidthPx×fullHeightPx raster whose full extent is `bounds`.
 *
 * Leaflet stretches an ImageOverlay linearly in longitude (x) and linearly in
 * Mercator-Y (y) — see projectIntoBounds in mercator.ts. So x interpolates
 * directly in longitude, but y MUST interpolate in Mercator-Y (row 0 = north),
 * otherwise adjacent tiles won't line up and seams appear. */
export const tileBounds = (
  rect: { x: number; y: number; widthPx: number; heightPx: number },
  fullWidthPx: number,
  fullHeightPx: number,
  bounds: GeoBounds,
): GeoBounds => {
  const west = bounds.west + (bounds.east - bounds.west) * (rect.x / fullWidthPx);
  const east = bounds.west + (bounds.east - bounds.west) * ((rect.x + rect.widthPx) / fullWidthPx);
  const yTop = mercatorY(bounds.north);
  const yBot = mercatorY(bounds.south);
  const north = invMercatorY(yTop - (yTop - yBot) * (rect.y / fullHeightPx));
  const south = invMercatorY(yTop - (yTop - yBot) * ((rect.y + rect.heightPx) / fullHeightPx));
  return { north, south, east, west };
};

/* Returns a copy of the grid with every tile's sub-bounds recomputed for a new
 * map extent. Needed after manual alignment: a non-georeferenced PDF is tiled
 * against a placeholder extent, so each tile's bounds must be re-derived once the
 * user places the map. A no-op when `bounds` matches what the tiles were built
 * with (the georeferenced path), so it's safe to apply unconditionally. */
export const retileBounds = (grid: TileGrid, bounds: GeoBounds): TileGrid => ({
  ...grid,
  tiles: grid.tiles.map((t) => ({
    ...t,
    bounds: tileBounds(t, grid.fullWidthPx, grid.fullHeightPx, bounds),
  })),
});

export interface TileScaleBudget {
  /* Desired long-edge of the full raster, in px (drives crispness). */
  targetLongEdgePx: number;
  /* Ceiling on total rendered pixels (guards extreme aspect ratios). */
  maxTotalPx: number;
  /* Ceiling on cols×rows so pathological pages don't emit thousands of tiles. */
  maxTiles: number;
  tileSize: number;
}

/* Render scale (relative to the page's natural size) for the full raster: aim
 * for `targetLongEdgePx` on the long edge, but clamp so total pixel area and
 * tile count stay within budget. Because rendering is tiled, the scale no longer
 * has to shrink to protect a single giant canvas — only these sanity ceilings.
 *
 * The area clamp uses the continuous approximation
 * cols·rows ≈ (baseW·s/ts)(baseH·s/ts) ≤ maxTiles. That approximation breaks for
 * extreme aspect ratios (a very wide, short page rounds rows up to 1, so cols can
 * still blow past maxTiles), so after it we verify the EXACT ceil-rounded tile
 * count and shrink the scale until it fits — a hard guarantee, not just a soft
 * guard. */
export const chooseTileScale = (
  baseWidth: number,
  baseHeight: number,
  { targetLongEdgePx, maxTotalPx, maxTiles, tileSize }: TileScaleBudget,
): number => {
  const longSide = Math.max(baseWidth, baseHeight, 1);
  const area = Math.max(baseWidth * baseHeight, 1);
  const byTarget = targetLongEdgePx / longSide;
  const byArea = Math.sqrt(maxTotalPx / area);
  const byTiles = tileSize * Math.sqrt(maxTiles / area);
  /* Upscale cap. PDFs are often small in points but hold vector/high-res raster
   * detail, so rendering above 1× adds real sharpness (not interpolation) — allow
   * up to 8× so the resolution targets above can actually be reached. The pixel
   * and tile-count budgets are the real guard against runaway output. */
  let scale = Math.min(byTarget, byArea, byTiles, 8);

  const tileCount = (s: number): number =>
    Math.max(1, Math.ceil((baseWidth * s) / tileSize)) *
    Math.max(1, Math.ceil((baseHeight * s) / tileSize));
  /* Exact per-axis guard: shrink until the real grid fits (bounded iterations). */
  for (let i = 0; i < 40 && scale > 0.01 && tileCount(scale) > maxTiles; i++) {
    scale *= 0.9;
  }
  return Math.max(scale, 0.01);
};
