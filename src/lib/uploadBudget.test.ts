import { describe, it, expect, afterEach, vi } from "vitest";
import { computeUploadBudget } from "./uploadBudget";

const MB = 1024 * 1024;

describe("computeUploadBudget", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("warns at 100 MB but blocks at 170 MB on low-memory phones (≤4 GB)", () => {
    const b = computeUploadBudget(10 * MB, 4);
    expect(b.softWarnBytes).toBe(100 * MB);
    expect(b.hardMaxBytes).toBe(170 * MB);
    expect(b.tileTargetLongEdgePx).toBe(6144);
    /* A 120 MB map sits in the warn-but-allow band (warn < size ≤ block). */
    expect(120 * MB).toBeGreaterThan(b.softWarnBytes);
    expect(120 * MB).toBeLessThanOrEqual(b.hardMaxBytes);
  });

  it("is generous on high-memory devices (≥8 GB): warn 150 MB, block 400 MB", () => {
    const b = computeUploadBudget(10 * MB, 8);
    expect(b.softWarnBytes).toBe(150 * MB);
    expect(b.hardMaxBytes).toBe(400 * MB);
    expect(b.tileTargetLongEdgePx).toBe(10240);
  });

  it("falls back to a conservative middle tier when device memory is unknown", () => {
    const b = computeUploadBudget(10 * MB, undefined);
    expect(b.softWarnBytes).toBe(150 * MB);
    expect(b.hardMaxBytes).toBe(250 * MB);
    expect(b.tileTargetLongEdgePx).toBe(8192);
  });

  it("targets a crisper tiled overlay on capable devices, safely capped everywhere", () => {
    const low = computeUploadBudget(10 * MB, 4);
    const high = computeUploadBudget(10 * MB, 8);
    /* A high-memory device renders at a higher long-edge than a low-memory one;
     * per-tile rendering keeps the memory peak flat regardless. */
    expect(low.tileTargetLongEdgePx).toBe(6144);
    expect(high.tileTargetLongEdgePx).toBe(10240);
    expect(high.tileTargetLongEdgePx).toBeGreaterThan(low.tileTargetLongEdgePx);
    /* Sanity ceilings are always present. */
    expect(high.maxTotalPx).toBeGreaterThan(0);
    expect(high.maxTiles).toBe(384);
  });

  it("renders small maps as PNG and large maps as JPEG (hybrid raster)", () => {
    expect(computeUploadBudget(10 * MB, 8).rasterFormat).toBe("png");
    expect(computeUploadBudget(120 * MB, 8).rasterFormat).toBe("jpeg");
  });

  it("caps the hard ceiling on touch devices regardless of reported memory", () => {
    /* A phone reports deviceMemory 8 (the cap), which would otherwise get the
     * 400 MB desktop ceiling — but the source-PDF decode crashes the tab first,
     * so the mobile signal forces a lower, crash-safe ceiling. */
    const phone = computeUploadBudget(10 * MB, 8, true);
    expect(phone.hardMaxBytes).toBe(120 * MB);
    expect(phone.softWarnBytes).toBe(60 * MB);
    /* But the render resolution is NOT capped by the mobile signal — an 8 GB phone
     * renders as sharp as a desktop (tiled render is per-tile safe). */
    expect(phone.tileTargetLongEdgePx).toBe(10240);
    /* A lower-RAM phone renders a bit smaller to keep import/storage sane. */
    expect(computeUploadBudget(10 * MB, 4, true).tileTargetLongEdgePx).toBe(8192);
    /* iOS Safari doesn't expose deviceMemory (undefined) — treat as high-end so
     * iPhones get the full-resolution render, not the low-RAM fallback. */
    expect(computeUploadBudget(10 * MB, undefined, true).tileTargetLongEdgePx).toBe(10240);
    /* Same-memory desktop keeps the generous ceiling. */
    expect(computeUploadBudget(10 * MB, 8, false).hardMaxBytes).toBe(400 * MB);
    /* A 154 MB map is blocked on mobile (clear message) but allowed on desktop. */
    expect(154 * MB).toBeGreaterThan(phone.hardMaxBytes);
  });

  it("honours the VITE_MAX_UPLOAD_MB override for the hard ceiling", () => {
    vi.stubEnv("VITE_MAX_UPLOAD_MB", "1");
    const b = computeUploadBudget(10 * MB, 8);
    expect(b.hardMaxBytes).toBe(1 * MB);
    /* Soft warn never exceeds the (now tiny) hard ceiling. */
    expect(b.softWarnBytes).toBe(1 * MB);
  });
});
