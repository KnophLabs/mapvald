import { describe, it, expect, vi, beforeEach } from "vitest";
import { isSupportedMapFile, isGpxFile, isPdfFile, parseMapFile } from "./mapImport";
import { parseGeoPdf } from "./geoPdfParser";
import { parseGpx } from "./gpxParser";

vi.mock("./geoPdfParser", () => ({ parseGeoPdf: vi.fn(async () => ({ kind: "pdf" })) }));
vi.mock("./gpxParser", () => ({ parseGpx: vi.fn(async () => ({ kind: "gpx" })) }));

const file = (name: string, type = ""): File => new File([new Uint8Array(1)], name, { type });

beforeEach(() => {
  vi.mocked(parseGeoPdf).mockClear();
  vi.mocked(parseGpx).mockClear();
});

describe("file-kind detection", () => {
  it("recognises PDF and GPX by extension and MIME", () => {
    expect(isPdfFile(file("a.pdf"))).toBe(true);
    expect(isPdfFile(file("a", "application/pdf"))).toBe(true);
    expect(isGpxFile(file("a.gpx"))).toBe(true);
    expect(isGpxFile(file("a", "application/gpx+xml"))).toBe(true);
  });

  it("accepts only supported files", () => {
    expect(isSupportedMapFile(file("a.pdf"))).toBe(true);
    expect(isSupportedMapFile(file("a.gpx"))).toBe(true);
    expect(isSupportedMapFile(file("a.txt", "text/plain"))).toBe(false);
    expect(isSupportedMapFile(file("a.png", "image/png"))).toBe(false);
  });
});

describe("parseMapFile dispatch", () => {
  it("routes a PDF to parseGeoPdf", async () => {
    await parseMapFile(file("map.pdf", "application/pdf"));
    expect(parseGeoPdf).toHaveBeenCalledOnce();
    expect(parseGpx).not.toHaveBeenCalled();
  });

  it("routes a GPX to parseGpx", async () => {
    await parseMapFile(file("route.gpx", "application/gpx+xml"));
    expect(parseGpx).toHaveBeenCalledOnce();
    expect(parseGeoPdf).not.toHaveBeenCalled();
  });
});
