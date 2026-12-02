import { describe, it, expect } from "vitest";
import { buildGpx, positionToGpxPoint, type GpxPoint } from "./gpx";

const points: GpxPoint[] = [
  { lat: 60.1, lon: 9.2, ele: 123.45, time: 1700000000000 },
  { lat: 60.2, lon: 9.3, ele: null, time: 1700000001000 },
];

describe("buildGpx", () => {
  it("emits one <trkpt> per point with lat/lon", () => {
    const xml = buildGpx("My Track", points);
    expect(xml).toContain('<gpx version="1.1"');
    expect(xml.match(/<trkpt /g)).toHaveLength(2);
    expect(xml).toContain('lat="60.1" lon="9.2"');
  });

  it("includes <ele> only when elevation is present (one-decimal)", () => {
    const xml = buildGpx("t", points);
    expect(xml).toContain("<ele>123.5</ele>");
    expect((xml.match(/<ele>/g) ?? []).length).toBe(1);
  });

  it("escapes XML special characters in the track name", () => {
    const xml = buildGpx("A & B <C>", []);
    expect(xml).toContain("A &amp; B &lt;C&gt;");
  });

  it("writes ISO-8601 timestamps", () => {
    const xml = buildGpx("t", points);
    expect(xml).toContain(new Date(1700000000000).toISOString());
  });
});

describe("positionToGpxPoint", () => {
  it("maps a GPS position, preferring its own timestamp", () => {
    const p = positionToGpxPoint({ lat: 1, lon: 2, accuracy: 5, timestamp: 999 });
    expect(p).toMatchObject({ lat: 1, lon: 2, ele: null, time: 999 });
  });
});
