import { describe, it, expect, vi, beforeEach } from "vitest";
import { renderHook, act } from "@testing-library/react";
import { useFileUpload } from "./useFileUpload";
import { parseMapFile } from "../../../lib/mapImport";
import { UploadError } from "../../../lib/uploadErrors";
import { UploadPhase } from "../UploadMapDialog.types";

/* parseMapFile lazy-loads pdf.js / renders canvas (browser-only) — stub just the
 * parse, but keep the REAL isSupportedMapFile so file-type validation is
 * genuinely exercised. */
vi.mock("../../../lib/mapImport", async (importActual) => {
  const actual = await importActual<typeof import("../../../lib/mapImport")>();
  return {
    ...actual,
    parseMapFile: vi.fn(async () => ({
      blob: new Blob(),
      thumbnail: new Blob(),
      bounds: { north: 1, south: 0, east: 1, west: 0 },
      hasGeoref: true,
      widthPx: 1,
      heightPx: 1,
    })),
  };
});

/* useConfirm needs a provider; stub it. Default to "accepted". */
const { confirmMock } = vi.hoisted(() => ({ confirmMock: vi.fn() }));
vi.mock("../../ConfirmDialog", () => ({ useConfirm: () => confirmMock }));

/* A File whose reported size we can set without allocating the bytes. */
const fileOfSize = (bytes: number, name = "map.pdf"): File => {
  const f = new File([new Uint8Array(1)], name, { type: "application/pdf" });
  Object.defineProperty(f, "size", { value: bytes });
  return f;
};

beforeEach(() => {
  confirmMock.mockReset();
  confirmMock.mockResolvedValue(true);
  vi.mocked(parseMapFile).mockClear();
});

const setup = (): {
  result: { current: ReturnType<typeof useFileUpload> };
  onUploaded: ReturnType<typeof vi.fn>;
  onOpenChange: ReturnType<typeof vi.fn>;
} => {
  const onUploaded = vi.fn();
  const onOpenChange = vi.fn();
  const { result } = renderHook(() => useFileUpload({ onUploaded, onOpenChange }));
  return { result, onUploaded, onOpenChange };
};

describe("useFileUpload", () => {
  it("rejects non-PDF files", async () => {
    const { result } = setup();
    await act(async () => {
      await result.current.handleFile(new File(["x"], "note.txt", { type: "text/plain" }));
    });
    expect(result.current.phase).toBe(UploadPhase.Error);
    expect(result.current.error).toBe("notPdf");
  });

  it("parses a valid PDF, reports it back, and closes", async () => {
    const { result, onUploaded, onOpenChange } = setup();
    await act(async () => {
      await result.current.handleFile(
        new File([new Uint8Array(10)], "map.pdf", { type: "application/pdf" }),
      );
    });
    expect(onUploaded).toHaveBeenCalledOnce();
    expect(onUploaded.mock.calls[0][1]).toBe("map"); /* filename without .pdf */
    expect(onOpenChange).toHaveBeenCalledWith(false);
  });

  it("passes a tiled parse result straight through to onUploaded", async () => {
    vi.mocked(parseMapFile).mockResolvedValueOnce({
      tiles: {
        tileSize: 1024,
        cols: 1,
        rows: 1,
        fullWidthPx: 512,
        fullHeightPx: 512,
        format: "jpeg",
        tiles: [
          {
            row: 0,
            col: 0,
            x: 0,
            y: 0,
            widthPx: 512,
            heightPx: 512,
            bounds: { north: 1, south: 0, east: 1, west: 0 },
            blob: new Blob(),
          },
        ],
      },
      thumbnail: new Blob(),
      bounds: { north: 1, south: 0, east: 1, west: 0 },
      hasGeoref: true,
      widthPx: 512,
      heightPx: 512,
    });
    const { result, onUploaded } = setup();
    await act(async () => {
      await result.current.handleFile(
        new File([new Uint8Array(10)], "tiled.pdf", { type: "application/pdf" }),
      );
    });
    expect(onUploaded).toHaveBeenCalledOnce();
    expect(onUploaded.mock.calls[0][0].tiles.tiles).toHaveLength(1);
    expect(onUploaded.mock.calls[0][0].blob).toBeUndefined();
  });

  it("accepts a GPX file and strips the .gpx extension", async () => {
    const { result, onUploaded } = setup();
    await act(async () => {
      await result.current.handleFile(
        new File([new Uint8Array(10)], "route.gpx", { type: "application/gpx+xml" }),
      );
    });
    expect(parseMapFile).toHaveBeenCalledOnce();
    expect(onUploaded).toHaveBeenCalledOnce();
    expect(onUploaded.mock.calls[0][1]).toBe("route"); /* filename without .gpx */
  });

  it("shows a clear message for a GPX file with no track", async () => {
    vi.mocked(parseMapFile).mockRejectedValueOnce(new UploadError("no_track", "empty"));
    const { result, onUploaded } = setup();
    await act(async () => {
      await result.current.handleFile(
        new File([new Uint8Array(10)], "empty.gpx", { type: "application/gpx+xml" }),
      );
    });
    expect(result.current.phase).toBe(UploadPhase.Error);
    expect(result.current.error).toBe("gpxNoTrack");
    expect(onUploaded).not.toHaveBeenCalled();
  });

  it("warns before importing a file over 150 MB and aborts if declined", async () => {
    confirmMock.mockResolvedValue(false);
    const { result, onUploaded } = setup();
    await act(async () => {
      await result.current.handleFile(fileOfSize(200 * 1024 * 1024, "huge.pdf"));
    });
    expect(confirmMock).toHaveBeenCalledOnce();
    expect(onUploaded).not.toHaveBeenCalled();
  });

  it("imports a file over 150 MB once the warning is accepted", async () => {
    const { result, onUploaded } = setup();
    await act(async () => {
      await result.current.handleFile(fileOfSize(200 * 1024 * 1024, "huge.pdf"));
    });
    expect(confirmMock).toHaveBeenCalledOnce();
    expect(onUploaded).toHaveBeenCalledOnce();
  });

  it("does not warn for files under the threshold", async () => {
    const { result } = setup();
    await act(async () => {
      await result.current.handleFile(fileOfSize(10 * 1024 * 1024));
    });
    expect(confirmMock).not.toHaveBeenCalled();
  });

  it("rejects a file over the hard ceiling without parsing or warning", async () => {
    const { result, onUploaded } = setup();
    /* 500 MB is above every device tier's ceiling, so it's blocked outright. */
    await act(async () => {
      await result.current.handleFile(fileOfSize(500 * 1024 * 1024, "massive.pdf"));
    });
    expect(result.current.phase).toBe(UploadPhase.Error);
    expect(result.current.error).toBe("fileTooBigBody");
    expect(result.current.errorHint).toBe("uploadTooBigHint");
    /* Crash prevention: we never start the heavy parse, and don't even prompt. */
    expect(parseMapFile).not.toHaveBeenCalled();
    expect(confirmMock).not.toHaveBeenCalled();
    expect(onUploaded).not.toHaveBeenCalled();
  });

  it("maps a parser failure to a friendly message instead of a raw error", async () => {
    vi.mocked(parseMapFile).mockRejectedValueOnce(new RangeError("Array buffer allocation failed"));
    const { result, onUploaded } = setup();
    await act(async () => {
      await result.current.handleFile(fileOfSize(10 * 1024 * 1024));
    });
    expect(result.current.phase).toBe(UploadPhase.Error);
    expect(result.current.error).toBe("renderFailed");
    expect(result.current.errorHint).toBe("uploadTooBigHint");
    expect(onUploaded).not.toHaveBeenCalled();
  });

  /* Phone tier (≤4 GB): warn at 100 MB, block at 170 MB. Pin deviceMemory so the
   * budget is deterministic regardless of the test host. */
  describe("on a low-memory phone (deviceMemory = 4)", () => {
    beforeEach(() => {
      Object.defineProperty(navigator, "deviceMemory", { value: 4, configurable: true });
    });
    afterEach(() => {
      delete (navigator as Navigator & { deviceMemory?: number }).deviceMemory;
    });

    it("warns but still uploads a file in the 100–170 MB band", async () => {
      const { result, onUploaded } = setup();
      await act(async () => {
        await result.current.handleFile(fileOfSize(120 * 1024 * 1024, "big.pdf"));
      });
      /* Warned, accepted, then parsed and reported — not blocked. */
      expect(confirmMock).toHaveBeenCalledOnce();
      expect(parseMapFile).toHaveBeenCalledOnce();
      expect(onUploaded).toHaveBeenCalledOnce();
    });

    it("blocks a file above the 170 MB ceiling", async () => {
      const { result, onUploaded } = setup();
      await act(async () => {
        await result.current.handleFile(fileOfSize(180 * 1024 * 1024, "huge.pdf"));
      });
      expect(result.current.phase).toBe(UploadPhase.Error);
      expect(result.current.error).toBe("fileTooBigBody");
      expect(confirmMock).not.toHaveBeenCalled();
      expect(parseMapFile).not.toHaveBeenCalled();
      expect(onUploaded).not.toHaveBeenCalled();
    });
  });
});
