export interface GeoBounds {
  north: number;
  south: number;
  east: number;
  west: number;
}

/* One image tile of a tiled map overlay. `blob` covers the pixel rectangle
 * [x, x+widthPx) × [y, y+heightPx) of the full raster; `bounds` is that
 * rectangle's geographic extent (interpolated in Web-Mercator-Y so tiles line
 * up exactly under a Leaflet ImageOverlay). */
export interface MapTile {
  row: number;
  col: number;
  x: number;
  y: number;
  widthPx: number;
  heightPx: number;
  bounds: GeoBounds;
  blob: Blob;
}

/* A single-zoom grid of tiles covering one map. Rendering tile-by-tile keeps the
 * memory peak to one small tile-canvas (not the whole page), which both prevents
 * the mobile OOM crash and lets us render at higher resolution for a crisper map. */
export interface TileGrid {
  tileSize: number;
  cols: number;
  rows: number;
  fullWidthPx: number;
  fullHeightPx: number;
  format: "jpeg" | "png";
  tiles: MapTile[];
}

/* A map is represented EITHER as a single `blob` (legacy PDFs, GPX basemaps,
 * small manually-aligned maps) OR as a `tiles` grid (new tiled PDF imports).
 * Exactly one is set; consumers branch on `tiles` and fall back to `blob`. */
export interface ParsedGeoPdf {
  blob?: Blob;
  tiles?: TileGrid;
  thumbnail: Blob;
  bounds: GeoBounds;
  hasGeoref: boolean;
  widthPx: number;
  heightPx: number;
}

export interface StoredMap {
  id: string;
  name: string;
  /* Legacy single-raster overlay. Absent on tiled maps. */
  blob?: Blob;
  /* Tiled overlay. Absent on legacy/GPX/manual single-blob maps. */
  tiles?: TileGrid;
  thumbnail: Blob;
  bounds: GeoBounds;
  fileSizeBytes: number;
  createdAt: number;
}
