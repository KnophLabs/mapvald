import { describe, it, expect } from "vitest";
import {
  DEFAULT_TILE_SIZE,
  chooseTileScale,
  gridDimensions,
  retileBounds,
  tileBounds,
  tileRects,
} from "./tileGrid";
import { mercatorY, invMercatorY } from "./mercator";
import type { GeoBounds, TileGrid } from "../types/GeoPdf.types";

const BOUNDS: GeoBounds = { north: 60, south: 59, east: 11, west: 10 };

describe("tileGrid — gridDimensions & tileRects", () => {
  it("computes cols/rows as ceil(dim / tileSize)", () => {
    expect(gridDimensions(2048, 1024, 1024)).toEqual({ cols: 2, rows: 1 });
    expect(gridDimensions(2049, 1025, 1024)).toEqual({ cols: 3, rows: 2 });
    expect(gridDimensions(1, 1, 1024)).toEqual({ cols: 1, rows: 1 });
  });

  it("clamps edge tiles to the raster (last col/row can be smaller)", () => {
    const rects = tileRects(1500, 1200, 1024);
    expect(rects).toHaveLength(4); /* 2×2 */
    const last = rects.find((r) => r.row === 1 && r.col === 1)!;
    expect(last.x).toBe(1024);
    expect(last.y).toBe(1024);
    expect(last.widthPx).toBe(1500 - 1024);
    expect(last.heightPx).toBe(1200 - 1024);
  });

  it("covers every pixel exactly once (no gaps, no overlaps)", () => {
    const W = 2600;
    const H = 1700;
    const rects = tileRects(W, H, 512);
    const area = rects.reduce((s, r) => s + r.widthPx * r.heightPx, 0);
    expect(area).toBe(W * H);
    /* Each tile starts where the previous one in its row/col ended. */
    for (const r of rects) {
      expect(r.x).toBe(r.col * 512);
      expect(r.y).toBe(r.row * 512);
      expect(r.x + r.widthPx).toBeLessThanOrEqual(W);
      expect(r.y + r.heightPx).toBeLessThanOrEqual(H);
    }
  });
});

describe("tileGrid — tileBounds", () => {
  it("a full-page tile reproduces the map bounds", () => {
    const b = tileBounds({ x: 0, y: 0, widthPx: 1000, heightPx: 500 }, 1000, 500, BOUNDS);
    expect(b.west).toBeCloseTo(BOUNDS.west, 9);
    expect(b.east).toBeCloseTo(BOUNDS.east, 9);
    expect(b.north).toBeCloseTo(BOUNDS.north, 9);
    expect(b.south).toBeCloseTo(BOUNDS.south, 9);
  });

  it("interpolates longitude linearly across x", () => {
    const left = tileBounds({ x: 0, y: 0, widthPx: 500, heightPx: 500 }, 1000, 500, BOUNDS);
    expect(left.west).toBeCloseTo(10, 9);
    expect(left.east).toBeCloseTo(10.5, 9);
  });

  it("splits y in Mercator space so adjacent tiles share an exact edge", () => {
    const W = 1000;
    const H = 1000;
    const top = tileBounds({ x: 0, y: 0, widthPx: W, heightPx: 500 }, W, H, BOUNDS);
    const bottom = tileBounds({ x: 0, y: 500, widthPx: W, heightPx: 500 }, W, H, BOUNDS);
    /* No seam: the bottom of the top tile equals the top of the bottom tile. */
    expect(top.south).toBeCloseTo(bottom.north, 9);
    /* The shared edge is the Mercator midpoint, NOT the latitude midpoint. */
    const merMid = invMercatorY((mercatorY(BOUNDS.north) + mercatorY(BOUNDS.south)) / 2);
    expect(top.south).toBeCloseTo(merMid, 9);
  });
});

describe("tileGrid — retileBounds", () => {
  /* A 2×1 grid whose tiles were built against a placeholder extent (all zeros),
   * as happens when a non-georeferenced PDF is tiled before manual alignment. */
  const placeholder: GeoBounds = { north: 0, south: 0, east: 0, west: 0 };
  const grid: TileGrid = {
    tileSize: 1024,
    cols: 2,
    rows: 1,
    fullWidthPx: 2048,
    fullHeightPx: 1024,
    format: "jpeg",
    tiles: [
      {
        row: 0,
        col: 0,
        x: 0,
        y: 0,
        widthPx: 1024,
        heightPx: 1024,
        bounds: placeholder,
        blob: new Blob(),
      },
      {
        row: 0,
        col: 1,
        x: 1024,
        y: 0,
        widthPx: 1024,
        heightPx: 1024,
        bounds: placeholder,
        blob: new Blob(),
      },
    ],
  };

  it("recomputes each tile's bounds from the final extent (manual-align fix)", () => {
    const final: GeoBounds = { north: 60, south: 59, east: 11, west: 10 };
    const out = retileBounds(grid, final);

    /* Left tile spans the west half; right tile the east half; together the map. */
    expect(out.tiles[0].bounds.west).toBeCloseTo(10, 9);
    expect(out.tiles[0].bounds.east).toBeCloseTo(10.5, 9);
    expect(out.tiles[1].bounds.east).toBeCloseTo(11, 9);
    expect(out.tiles[0].bounds.north).toBeCloseTo(60, 9);
    /* Original grid is untouched (pure). */
    expect(grid.tiles[0].bounds).toBe(placeholder);
    /* Blobs are carried through unchanged. */
    expect(out.tiles[0].blob).toBe(grid.tiles[0].blob);
  });

  it("is a no-op when bounds already match (georeferenced path)", () => {
    const b: GeoBounds = { north: 60, south: 59, east: 11, west: 10 };
    const withBounds = retileBounds(grid, b);
    const again = retileBounds(withBounds, b);
    expect(again.tiles[0].bounds).toEqual(withBounds.tiles[0].bounds);
  });
});

describe("tileGrid — chooseTileScale", () => {
  const budget = {
    targetLongEdgePx: 8192,
    maxTotalPx: 120_000_000,
    maxTiles: 256,
    tileSize: DEFAULT_TILE_SIZE,
  };

  it("hits the long-edge target for a normal page", () => {
    /* 1000×700 page → scale ≈ 8192/1000 = 8.192, capped at the 8× upscale limit. */
    expect(chooseTileScale(1000, 700, budget)).toBeCloseTo(8, 6);
    /* A larger page not hitting the 8× cap scales to the target long edge. */
    const s = chooseTileScale(4000, 3000, budget);
    expect(4000 * s).toBeCloseTo(8192, 0);
  });

  it("never exceeds the tile-count budget (exact)", () => {
    const s = chooseTileScale(20000, 15000, budget);
    const { cols, rows } = gridDimensions(
      Math.ceil(20000 * s),
      Math.ceil(15000 * s),
      DEFAULT_TILE_SIZE,
    );
    expect(cols * rows).toBeLessThanOrEqual(budget.maxTiles);
  });

  it("holds the tile-count guard for extreme aspect ratios", () => {
    /* A very wide, short page: rows rounds up to 1, so a pure area clamp would
     * let cols blow past maxTiles. The exact ceil-based guard must still hold. */
    const tiny = { ...budget, targetLongEdgePx: 1_000_000, maxTiles: 64 };
    const s = chooseTileScale(500_000, 300, tiny);
    const { cols, rows } = gridDimensions(
      Math.ceil(500_000 * s),
      Math.ceil(300 * s),
      DEFAULT_TILE_SIZE,
    );
    expect(cols * rows).toBeLessThanOrEqual(tiny.maxTiles);
  });

  it("never exceeds the total-pixel budget", () => {
    const tight = { ...budget, maxTotalPx: 4_000_000 };
    const s = chooseTileScale(4000, 3000, tight);
    expect(4000 * s * (3000 * s)).toBeLessThanOrEqual(tight.maxTotalPx + 1);
  });

  it("returns a positive scale even for degenerate input", () => {
    expect(chooseTileScale(0, 0, budget)).toBeGreaterThan(0);
  });
});
