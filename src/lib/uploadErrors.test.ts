import { describe, it, expect } from "vitest";
import { UploadError, classifyUploadError } from "./uploadErrors";

describe("classifyUploadError", () => {
  it("passes a typed UploadError's code through unchanged", () => {
    expect(classifyUploadError(new UploadError("render_failed"))).toBe("render_failed");
    expect(classifyUploadError(new UploadError("decode_failed"))).toBe("decode_failed");
  });

  it("maps an IndexedDB quota error to storage_full", () => {
    const err = new Error("The quota has been exceeded.");
    err.name = "QuotaExceededError";
    expect(classifyUploadError(err)).toBe("storage_full");
  });

  it("treats allocation/memory failures as too_large", () => {
    expect(classifyUploadError(new RangeError("Invalid array length"))).toBe("too_large");
    expect(classifyUploadError(new Error("Array buffer allocation failed"))).toBe("too_large");
    expect(classifyUploadError(new Error("Out of memory"))).toBe("too_large");
  });

  it("recognises render and encode failures", () => {
    expect(classifyUploadError(new Error("No 2d context"))).toBe("render_failed");
    expect(classifyUploadError(new Error("Failed to encode canvas"))).toBe("decode_failed");
  });

  it("falls back to unknown for unrecognised errors", () => {
    expect(classifyUploadError(new Error("something odd"))).toBe("unknown");
    expect(classifyUploadError("a string")).toBe("unknown");
  });
});
