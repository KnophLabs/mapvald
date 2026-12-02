/* Device-aware budget for importing a map PDF on this device.
 *
 * A large GeoPDF (100 MB+) can OOM-crash a phone browser tab while loading —
 * a crash JavaScript cannot catch. So we (a) refuse files above a ceiling before
 * any parsing, and (b) size the tiled render to the device. Both are tuned to the
 * device's available memory. */

export type RasterFormat = "png" | "jpeg";

export interface UploadBudget {
  /* Refuse files larger than this before parsing (crash prevention). */
  hardMaxBytes: number;
  /* Warn ("stored in device memory, continue?") above this, but still allow. */
  softWarnBytes: number;
  /* Target long-edge in px for the tiled overlay. Tiled rendering never allocates
   * a full-page canvas, so higher resolution costs no extra memory peak — just a
   * crisper map. */
  tileTargetLongEdgePx: number;
  /* Ceiling on total tiled pixels (guards extreme aspect ratios / storage). */
  maxTotalPx: number;
  /* Ceiling on tile count (cols × rows) so pathological pages don't blow up. */
  maxTiles: number;
  /* Hybrid raster: lossless PNG for small maps, JPEG for large ones (far
   * smaller in memory + IndexedDB, which is what raises the practical ceiling). */
  rasterFormat: RasterFormat;
  /* Quality used when rasterFormat === "jpeg". */
  rasterQuality: number;
}

const MB = 1024 * 1024;

/* Files at/above this size render to JPEG instead of PNG (hybrid raster rule). */
const JPEG_ABOVE_BYTES = 40 * MB;

/* Whether this is a touch / mobile device. deviceMemory caps at 8, so an 8 GB
 * phone is indistinguishable from a desktop by RAM alone; a coarse pointer is a
 * reliable proxy for "phone/tablet", where the source-PDF decode OOM-crashes the
 * tab on large files. Used to apply a lower, crash-safe hard ceiling. */
export const isMobileLike = (): boolean => {
  if (typeof window === "undefined" || typeof window.matchMedia !== "function") return false;
  try {
    return window.matchMedia("(pointer: coarse)").matches;
  } catch {
    return false;
  }
};

/* navigator.deviceMemory: approximate device RAM in GB, capped at 8 for privacy.
 * Undefined on Safari / Firefox, where we fall back to a conservative tier. */
export const getDeviceMemoryGb = (): number | undefined => {
  if (typeof navigator === "undefined") return undefined;
  const m = (navigator as Navigator & { deviceMemory?: number }).deviceMemory;
  return typeof m === "number" && m > 0 ? m : undefined;
};

/* Optional per-deployment ceiling override (VITE_MAX_UPLOAD_MB), in MB. Lets a
 * deployment tune the limit without a code change. */
const envMaxBytes = (): number | undefined => {
  const raw = import.meta.env.VITE_MAX_UPLOAD_MB as string | undefined;
  if (!raw) return undefined;
  const mb = Number.parseInt(raw, 10);
  return Number.isFinite(mb) && mb > 0 ? mb * MB : undefined;
};

interface Tier {
  hardMaxBytes: number;
  softWarnBytes: number;
  tileTargetLongEdgePx: number;
  maxTotalPx: number;
}

/* Tile count is bounded by memory-per-tile (constant), not device RAM, so a
 * single ceiling is fine across tiers. Raised alongside the higher resolutions
 * below so wide maps aren't down-scaled before hitting the pixel cap. */
const MAX_TILES = 384;

/* Tier by available memory. Unknown deviceMemory → conservative middle tier so
 * we don't over-promise on a phone that doesn't expose the API (iOS Safari).
 *
 * Two thresholds per tier: softWarnBytes (a "this is large, may be slow or fail
 * on this device — continue?" prompt that still allows the upload) and
 * hardMaxBytes (a refusal — past this an OOM tab-crash is near-certain, and
 * that crash can't be caught, so we must block rather than warn). */
const tierFor = (deviceMemoryGb: number | undefined, mobile: boolean): Tier => {
  if (mobile) {
    /* Touch devices. Two INDEPENDENT concerns:
     *  1) File-size ceiling: the source-PDF ArrayBuffers (~2× file size) OOM-crash
     *     the tab before rendering even starts, and that crash is uncatchable. So
     *     block past 120 MB with a clear message rather than a silent reload.
     *  2) Render resolution: the tiled render peak is one small tile regardless of
     *     RAM, so a phone can render just as sharp as a desktop — we only scale it
     *     by available memory to keep import time / storage sane on low-end phones.
     * A modern 8 GB phone (deviceMemory caps at 8; undefined on iOS ≈ high-end)
     * therefore gets the full desktop-class 10240px overlay. */
    const highRam = deviceMemoryGb === undefined || deviceMemoryGb >= 8;
    return {
      hardMaxBytes: 120 * MB,
      softWarnBytes: 60 * MB,
      tileTargetLongEdgePx: highRam ? 10240 : 8192,
      maxTotalPx: highRam ? 120_000_000 : 96_000_000,
    };
  }
  if (deviceMemoryGb !== undefined && deviceMemoryGb <= 4) {
    /* Phones / low-memory: warn from 100 MB, block past 170 MB. Tiled render
     * peak is one small tile regardless, so we can afford a crisp 6144px overlay;
     * total pixels are capped to keep stored/synced size reasonable. */
    return {
      hardMaxBytes: 170 * MB,
      softWarnBytes: 100 * MB,
      tileTargetLongEdgePx: 6144,
      maxTotalPx: 64_000_000,
    };
  }
  if (deviceMemoryGb !== undefined && deviceMemoryGb >= 8) {
    /* Desktops / high-memory (and phones, since deviceMemory caps at 8): a very
     * crisp 10240px tiled overlay. Safe even on a mis-tiered phone because tiled
     * rendering never allocates a full-page canvas. */
    return {
      hardMaxBytes: 400 * MB,
      softWarnBytes: 150 * MB,
      tileTargetLongEdgePx: 10240,
      maxTotalPx: 160_000_000,
    };
  }
  /* Unknown, or 5–7 GB: middle ground. */
  return {
    hardMaxBytes: 250 * MB,
    softWarnBytes: 150 * MB,
    tileTargetLongEdgePx: 8192,
    maxTotalPx: 100_000_000,
  };
};

export const computeUploadBudget = (
  fileSizeBytes: number,
  deviceMemoryGb: number | undefined = getDeviceMemoryGb(),
  mobile: boolean = isMobileLike(),
): UploadBudget => {
  const tier = tierFor(deviceMemoryGb, mobile);
  const hardMaxBytes = envMaxBytes() ?? tier.hardMaxBytes;
  /* Warn threshold per tier, but never above the (possibly overridden) block. */
  const softWarnBytes = Math.min(tier.softWarnBytes, hardMaxBytes);
  return {
    hardMaxBytes,
    softWarnBytes,
    tileTargetLongEdgePx: tier.tileTargetLongEdgePx,
    maxTotalPx: tier.maxTotalPx,
    maxTiles: MAX_TILES,
    rasterFormat: fileSizeBytes >= JPEG_ABOVE_BYTES ? "jpeg" : "png",
    /* Near-lossless quality used whenever a tile is encoded as JPEG — sharpens
     * the fine lines/labels topo maps are full of, at a modest size cost over 0.9. */
    rasterQuality: 0.93,
  };
};
