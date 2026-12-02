import { describe, it, expect } from "vitest";
import {
  resolveProjection,
  utmDefFromZone,
  boundsFromCorners,
  isPlausibleBounds,
  normaliseRect,
  fitGeoTransform,
  boundsForView,
  cornersFromExtent,
  cornersFromLpts,
  type GeoCorner,
} from "./geoPdfParser.utils";
import { mercatorY } from "./mercator";

describe("resolveProjection", () => {
  it("resolves known EPSG codes", () => {
    expect(resolveProjection("EPSG:4326")).toContain("longlat");
    expect(resolveProjection("EPSG:3857")).toContain("merc");
  });

  it("parses UTM zone descriptors (N and S)", () => {
    expect(resolveProjection("UTM zone 32N")).toBe(utmDefFromZone(32, true));
    expect(resolveProjection("UTM 33S")).toBe(utmDefFromZone(33, false));
  });

  it("returns null for unknown descriptors", () => {
    expect(resolveProjection("EPSG:99999")).toBeNull();
    expect(resolveProjection("garbage")).toBeNull();
  });
});

describe("boundsFromCorners", () => {
  it("computes the bounding box from corner lat/lon", () => {
    const b = boundsFromCorners([
      { lat: 60, lon: 9 },
      { lat: 61, lon: 10 },
      { lat: 59, lon: 8 },
    ]);
    expect(b).toEqual({ north: 61, south: 59, east: 10, west: 8 });
  });
});

describe("isPlausibleBounds", () => {
  it("accepts a sane box", () => {
    expect(isPlausibleBounds({ north: 61, south: 59, east: 10, west: 8 })).toBe(true);
  });

  it("rejects inverted or out-of-range boxes", () => {
    expect(isPlausibleBounds({ north: 59, south: 61, east: 10, west: 8 })).toBe(false);
    expect(isPlausibleBounds({ north: 100, south: 59, east: 10, west: 8 })).toBe(false);
    expect(isPlausibleBounds({ north: 61, south: 59, east: 200, west: 8 })).toBe(false);
    expect(isPlausibleBounds({ north: NaN, south: 59, east: 10, west: 8 })).toBe(false);
  });
});

describe("normaliseRect", () => {
  it("orders corners so x0 < x1 and y0 < y1", () => {
    expect(normaliseRect([100, 200, 0, 0])).toEqual([0, 0, 100, 200]);
  });

  it("rejects rects that are malformed or have no area", () => {
    expect(normaliseRect([0, 0, 100])).toBeNull();
    expect(normaliseRect([0, 0, 0, 200])).toBeNull();
    expect(normaliseRect([0, 0, 100, NaN])).toBeNull();
  });
});

/* A north-up map frame occupying x 0..1000, y 0..500 of PDF user space. */
const squareCorners: GeoCorner[] = [
  { x: 0, y: 500, lat: 59, lon: 8 },
  { x: 1000, y: 500, lat: 59, lon: 10 },
  { x: 0, y: 0, lat: 58, lon: 8 },
  { x: 1000, y: 0, lat: 58, lon: 10 },
];

describe("fitGeoTransform", () => {
  it("recovers the mapping from an axis-aligned north-up frame", () => {
    const t = fitGeoTransform(squareCorners);
    expect(t).not.toBeNull();
    /* Longitude is linear in x, so 2 degrees over 1000 units. */
    expect(t!.lonPerX).toBeCloseTo(0.002, 12);
    expect(t!.lon0).toBeCloseTo(8, 12);
    /* Latitude is linear in MERCATOR-Y, not in degrees. */
    expect(t!.mercYPerY * 0 + t!.mercY0).toBeCloseTo(mercatorY(58), 12);
    expect(t!.mercYPerY * 500 + t!.mercY0).toBeCloseTo(mercatorY(59), 12);
  });

  it("is independent of corner ordering", () => {
    const shuffled = [squareCorners[3], squareCorners[0], squareCorners[2], squareCorners[1]];
    expect(fitGeoTransform(shuffled)).toEqual(fitGeoTransform(squareCorners));
  });

  it("rejects a skewed frame, where longitude depends on y too", () => {
    const skewed: GeoCorner[] = [
      { x: 0, y: 500, lat: 59, lon: 8 },
      { x: 1000, y: 500, lat: 59, lon: 10 },
      { x: 0, y: 0, lat: 58, lon: 8.4 },
      { x: 1000, y: 0, lat: 58, lon: 10.4 },
    ];
    expect(fitGeoTransform(skewed)).toBeNull();
  });

  it("rejects degenerate or unusable input", () => {
    expect(fitGeoTransform(squareCorners.slice(0, 2))).toBeNull();
    /* Zero longitude span: every corner on one meridian. */
    expect(fitGeoTransform(squareCorners.map((c) => ({ ...c, lon: 8 })))).toBeNull();
    expect(fitGeoTransform(squareCorners.map((c) => ({ ...c, lat: 200 })))).toBeNull();
    expect(fitGeoTransform(squareCorners.map((c) => ({ ...c, x: NaN })))).toBeNull();
  });
});

describe("boundsForView", () => {
  it("returns the frame's own extent when the view is the frame", () => {
    const b = boundsForView(fitGeoTransform(squareCorners)!, [0, 0, 1000, 500]);
    expect(b.west).toBeCloseTo(8, 9);
    expect(b.east).toBeCloseTo(10, 9);
    expect(b.south).toBeCloseTo(58, 9);
    expect(b.north).toBeCloseTo(59, 9);
  });

  it("extrapolates when the page crops the frame — the MAP-19 case", () => {
    /* The page shows only the bottom 400 of the frame's 500 units, so its top
     * edge is well SOUTH of the frame's north edge. Reading the frame's extent
     * off GPTS and stretching the page over it is exactly what pushed the
     * overlay north. */
    const b = boundsForView(fitGeoTransform(squareCorners)!, [0, 0, 1000, 400]);
    expect(b.south).toBeCloseTo(58, 9);
    expect(b.north).toBeLessThan(59);
    /* Interpolated in Mercator-Y at 80% of the frame's height. */
    const expected = mercatorY(58) + 0.8 * (mercatorY(59) - mercatorY(58));
    expect(mercatorY(b.north)).toBeCloseTo(expected, 12);
  });

  it("extrapolates past the frame when the page is larger than it", () => {
    const b = boundsForView(fitGeoTransform(squareCorners)!, [0, 0, 1000, 600]);
    expect(b.north).toBeGreaterThan(59);
  });

  it("keeps north > south and east > west regardless of axis direction", () => {
    /* A frame whose y axis runs the other way still yields an ordered box. */
    const flipped = squareCorners.map((c) => ({ ...c, y: 500 - c.y }));
    const b = boundsForView(fitGeoTransform(flipped)!, [0, 0, 1000, 500]);
    expect(b.north).toBeGreaterThan(b.south);
    expect(b.east).toBeGreaterThan(b.west);
  });
});

describe("cornersFromExtent", () => {
  it("places the GPTS bounding box on the rect, north-up", () => {
    const corners = cornersFromExtent(
      [0, 0, 1000, 500],
      [
        { lat: 59, lon: 10 },
        { lat: 58, lon: 8 },
      ],
    );
    /* Top of the rect (y = 500) is north; left (x = 0) is west. */
    expect(corners).toContainEqual({ x: 0, y: 500, lat: 59, lon: 8 });
    expect(corners).toContainEqual({ x: 1000, y: 0, lat: 58, lon: 10 });
  });
});

describe("cornersFromLpts", () => {
  it("locates each GPTS pair at its LPTS fraction of the BBox", () => {
    const corners = cornersFromLpts(
      [0, 0, 1000, 500],
      [0, 1, 1, 0],
      [
        { lat: 59, lon: 8 },
        { lat: 58, lon: 10 },
      ],
    );
    expect(corners).toEqual([
      { x: 0, y: 500, lat: 59, lon: 8 },
      { x: 1000, y: 0, lat: 58, lon: 10 },
    ]);
  });

  it("resolves fractions against a BBox that is offset and larger than the page", () => {
    /* Mosbukta's shape: the BBox extends above the page, so an LPTS of 1 lands
     * past the page's top edge rather than on it. */
    const corners = cornersFromLpts([0, 0, 2552, 1985.15625], [0, 1], [{ lat: 59, lon: 8 }]);
    expect(corners![0].y).toBeCloseTo(1985.15625, 9);
  });

  it("returns null when LPTS and GPTS don't correspond", () => {
    expect(
      cornersFromLpts(
        [0, 0, 1000, 500],
        [0, 1],
        [
          { lat: 59, lon: 8 },
          { lat: 58, lon: 10 },
        ],
      ),
    ).toBeNull();
    expect(cornersFromLpts([0, 0, 1000, 500], [0, NaN], [{ lat: 59, lon: 8 }])).toBeNull();
  });
});
