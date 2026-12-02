/* Typed errors for the map import pipeline so the UI can show a meaningful,
 * actionable message instead of a raw/opaque one (or a generic crash page). */

export type UploadErrorCode =
  | "too_large" /* memory pressure — file/render too big for this device */
  | "render_failed" /* canvas/render step failed */
  | "decode_failed" /* encoding the rendered image failed */
  | "storage_full" /* IndexedDB quota exceeded saving locally */
  | "no_track" /* a GPX file with no usable track/route/waypoints */
  | "unknown";

export class UploadError extends Error {
  readonly code: UploadErrorCode;
  constructor(code: UploadErrorCode, message?: string) {
    super(message ?? code);
    this.name = "UploadError";
    this.code = code;
  }
}

/* Best-effort classification of any thrown value into an actionable code. Typed
 * UploadErrors pass through; everything else is sniffed for known signatures. */
export const classifyUploadError = (err: unknown): UploadErrorCode => {
  if (err instanceof UploadError) return err.code;

  /* Browser storage quota (IndexedDB) — the device is out of space. */
  const name = err instanceof Error ? err.name : "";
  if (name === "QuotaExceededError") return "storage_full";

  /* Allocation failures signal memory pressure (huge buffer / canvas). */
  if (err instanceof RangeError) return "too_large";
  const msg = (err instanceof Error ? err.message : String(err)).toLowerCase();
  if (
    msg.includes("allocation failed") ||
    msg.includes("out of memory") ||
    msg.includes("array buffer")
  ) {
    return "too_large";
  }
  if (msg.includes("2d context") || msg.includes("render")) return "render_failed";
  if (msg.includes("encode") || msg.includes("toblob")) return "decode_failed";
  return "unknown";
};
