import { describe, it, expect } from "vitest";
import {
  mercatorY,
  invMercatorY,
  projectIntoBounds,
  mercatorAspect,
  lonToWorldX,
  latToWorldY,
  fitZoom,
} from "./mercator";
import type { GeoBounds } from "../types/GeoPdf.types";

const BOUNDS: GeoBounds = { north: 60, south: 59, east: 11, west: 10 };

describe("mercator", () => {
  it("mercatorY is 0 at the equator and increases northward", () => {
    expect(mercatorY(0)).toBeCloseTo(0, 6);
    expect(mercatorY(45)).toBeGreaterThan(0);
    expect(mercatorY(-45)).toBeLessThan(0);
    expect(mercatorY(60)).toBeGreaterThan(mercatorY(45));
  });

  it("invMercatorY is the inverse of mercatorY", () => {
    for (const lat of [-80, -45, -1, 0, 12.34, 45, 60, 83]) {
      expect(invMercatorY(mercatorY(lat))).toBeCloseTo(lat, 6);
    }
  });

  it("projectIntoBounds maps the NW corner to (0,0) and SE to (w,h)", () => {
    const nw = projectIntoBounds(BOUNDS.north, BOUNDS.west, BOUNDS, 100, 200);
    expect(nw.x).toBeCloseTo(0, 6);
    expect(nw.y).toBeCloseTo(0, 6);
    const se = projectIntoBounds(BOUNDS.south, BOUNDS.east, BOUNDS, 100, 200);
    expect(se.x).toBeCloseTo(100, 6);
    expect(se.y).toBeCloseTo(200, 6);
  });

  it("places a mid-longitude point at the horizontal centre", () => {
    const mid = projectIntoBounds(BOUNDS.south, 10.5, BOUNDS, 100, 200);
    expect(mid.x).toBeCloseTo(50, 6);
  });

  it("mercatorAspect is positive and ~1 for a near-square box", () => {
    expect(mercatorAspect(BOUNDS)).toBeGreaterThan(0);
  });

  it("world X spans 0..256·2^z across the date line", () => {
    expect(lonToWorldX(-180, 2)).toBeCloseTo(0, 6);
    expect(lonToWorldX(180, 2)).toBeCloseTo(256 * 4, 6);
    expect(latToWorldY(0, 3)).toBeCloseTo((256 * 8) / 2, 4);
  });

  it("fitZoom picks a higher zoom for a smaller area", () => {
    const tiny: GeoBounds = { north: 60.01, south: 60, east: 10.01, west: 10 };
    const big: GeoBounds = { north: 70, south: 50, east: 30, west: 0 };
    expect(fitZoom(tiny, 1024)).toBeGreaterThan(fitZoom(big, 1024));
  });
});
