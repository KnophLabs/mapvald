import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { parseGpxDocument, boundsFromLatLngs } from "./gpxParser";
import { UploadError } from "./uploadErrors";

/* The committed fixture is a real exported hiking track (single trkseg). */
const FIXTURE = readFileSync(
  "tests/maps/fra-l-nset-til-dindalshytta-via-blokkhus-route.gpx",
  "utf8",
);

describe("parseGpxDocument", () => {
  it("extracts the track points and name from a real GPX file", () => {
    const data = parseGpxDocument(FIXTURE);
    expect(data.segments.length).toBeGreaterThanOrEqual(1);
    const total = data.segments.reduce((n, s) => n + s.length, 0);
    expect(total).toBeGreaterThan(100);
    /* First point of the fixture is near Lønset, Norway. */
    const first = data.segments[0][0];
    expect(first.lat).toBeCloseTo(62.57, 1);
    expect(first.lon).toBeCloseTo(9.385, 1);
    expect(data.name).toContain("Dindalshytta");
  });

  it("parses a minimal route (rte/rtept) as a segment", () => {
    const xml = `<?xml version="1.0"?><gpx xmlns="http://www.topografix.com/GPX/1/1">
      <rte><name>r</name><rtept lat="1" lon="2"/><rtept lat="3" lon="4"/></rte></gpx>`;
    const data = parseGpxDocument(xml);
    expect(data.segments).toHaveLength(1);
    expect(data.segments[0]).toHaveLength(2);
  });

  it("throws no_track for a GPX with no points", () => {
    const xml = `<?xml version="1.0"?><gpx xmlns="http://www.topografix.com/GPX/1/1"></gpx>`;
    try {
      parseGpxDocument(xml);
      expect.unreachable("should have thrown");
    } catch (e) {
      expect(e).toBeInstanceOf(UploadError);
      expect((e as UploadError).code).toBe("no_track");
    }
  });

  it("throws no_track for malformed XML", () => {
    expect(() => parseGpxDocument("<gpx><trk>")).toThrowError(UploadError);
  });
});

describe("boundsFromLatLngs", () => {
  it("computes a padded bounding box that contains every point", () => {
    const pts = [
      { lat: 62.0, lon: 9.0 },
      { lat: 62.5, lon: 9.4 },
      { lat: 62.2, lon: 9.1 },
    ];
    const b = boundsFromLatLngs(pts);
    expect(b.north).toBeGreaterThan(62.5);
    expect(b.south).toBeLessThan(62.0);
    expect(b.east).toBeGreaterThan(9.4);
    expect(b.west).toBeLessThan(9.0);
  });

  it("gives a single point a non-zero span so the raster has area", () => {
    const b = boundsFromLatLngs([{ lat: 10, lon: 20 }]);
    expect(b.north).toBeGreaterThan(b.south);
    expect(b.east).toBeGreaterThan(b.west);
  });
});
