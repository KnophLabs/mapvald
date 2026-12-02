import { describe, it, expect, vi, beforeEach } from "vitest";
import { renderHook, act } from "@testing-library/react";

/* vi.hoisted, because vi.mock is lifted above every other statement in the file
   and a plain `const` would not exist yet when the factory runs. */
const { toastError, downloadGpx } = vi.hoisted(() => ({
  toastError: vi.fn(),
  downloadGpx: vi.fn(),
}));

vi.mock("sonner", () => ({ toast: { error: toastError, success: vi.fn() } }));
vi.mock("@/lib/gpx", () => ({
  downloadGpx: (name: string, points: unknown[]) => downloadGpx(name, points),
  positionToGpxPoint: (p: { lat: number; lon: number; timestamp: number }) => ({
    lat: p.lat,
    lon: p.lon,
    time: new Date(p.timestamp).toISOString(),
  }),
}));

import { useTrackRecording } from "./useTrackRecording";
import { GpsStatus } from "@/hooks/useGpsPosition";

const gpsWith = (
  position: { lat: number; lon: number; timestamp: number } | null,
  enabled = true,
): Parameters<typeof useTrackRecording>[0]["gps"] => ({
  status: GpsStatus.Active,
  position: position as never,
  enabled,
  enable: vi.fn(),
  disable: vi.fn(),
});

beforeEach(() => {
  toastError.mockClear();
  downloadGpx.mockClear();
});

describe("useTrackRecording", () => {
  it("refuses to start without GPS", () => {
    /* Recording with the sensor off produces an empty file, and the user would
       only find out at the end of the walk. */
    const { result } = renderHook(() =>
      useTrackRecording({ gps: gpsWith(null, false), activeMapName: "Chart" }),
    );

    act(() => result.current.toggle());

    expect(result.current.recording).toBe(false);
    expect(toastError).toHaveBeenCalledWith("trackNeedsGps");
  });

  it("collects fixes while recording", () => {
    const { result, rerender } = renderHook(
      ({ position }) => useTrackRecording({ gps: gpsWith(position), activeMapName: "Chart" }),
      { initialProps: { position: { lat: 60, lon: 5, timestamp: 1000 } } },
    );

    act(() => result.current.toggle());
    expect(result.current.recording).toBe(true);

    rerender({ position: { lat: 60.1, lon: 5.1, timestamp: 2000 } });
    expect(result.current.trackPoints).toHaveLength(2);
  });

  it("ignores a repeated fix at the same instant", () => {
    /* The browser re-emits the same position while standing still; without this
       the exported file fills with duplicates. */
    const { result, rerender } = renderHook(
      ({ position }) => useTrackRecording({ gps: gpsWith(position), activeMapName: "Chart" }),
      { initialProps: { position: { lat: 60, lon: 5, timestamp: 1000 } } },
    );

    act(() => result.current.toggle());
    rerender({ position: { lat: 60, lon: 5, timestamp: 1000 } });

    expect(result.current.trackPoints).toHaveLength(1);
  });

  it("will not export a track of fewer than two points", () => {
    /* One fix is a dot, and most GPX readers reject it. */
    const { result } = renderHook(() =>
      useTrackRecording({
        gps: gpsWith({ lat: 60, lon: 5, timestamp: 1000 }),
        activeMapName: "Chart",
      }),
    );

    act(() => result.current.toggle());
    act(() => result.current.toggle());

    expect(downloadGpx).not.toHaveBeenCalled();
    expect(toastError).toHaveBeenCalledWith("toastNoTrackPoints");
  });

  it("exports a named file when stopped with a real track", () => {
    const { result, rerender } = renderHook(
      ({ position }) => useTrackRecording({ gps: gpsWith(position), activeMapName: "Chart" }),
      { initialProps: { position: { lat: 60, lon: 5, timestamp: 1000 } } },
    );

    act(() => result.current.toggle());
    rerender({ position: { lat: 60.1, lon: 5.1, timestamp: 2000 } });
    act(() => result.current.toggle());

    expect(result.current.recording).toBe(false);
    expect(downloadGpx).toHaveBeenCalledOnce();
    /* Named after the map being walked, so a folder of exports is readable. */
    expect(downloadGpx.mock.calls[0][0]).toMatch(/^Chart-\d{4}-\d{2}-\d{2}$/);
  });

  it("discards the previous track when a new recording starts", () => {
    /* A second walk must not continue the first one's line across the map.
       It does not come back empty, though: the current fix is captured
       immediately, which is what makes the start of the walk the start of the
       track. */
    const { result, rerender } = renderHook(
      ({ position }) => useTrackRecording({ gps: gpsWith(position), activeMapName: "Chart" }),
      { initialProps: { position: { lat: 60, lon: 5, timestamp: 1000 } } },
    );

    act(() => result.current.toggle());
    rerender({ position: { lat: 60.1, lon: 5.1, timestamp: 2000 } });
    act(() => result.current.toggle());
    expect(result.current.trackPoints).toHaveLength(2);

    act(() => result.current.toggle());

    expect(result.current.trackPoints).toEqual([{ lat: 60.1, lon: 5.1 }]);
  });
});
