import { describe, it, expect, vi, afterEach } from "vitest";
import { logger } from "./logger";

afterEach(() => {
  vi.restoreAllMocks();
});

describe("logger", () => {
  it("error always writes to console.error with a level prefix", () => {
    const spy = vi.spyOn(console, "error").mockImplementation(() => {});
    const err = new Error("boom");
    logger.error("upload failed", err, { mapId: "m1" });
    expect(spy).toHaveBeenCalledOnce();
    expect(spy.mock.calls[0][0]).toContain("[error] upload failed");
    expect(spy.mock.calls[0][1]).toBe(err);
  });

  it("warn always writes to console.warn", () => {
    const spy = vi.spyOn(console, "warn").mockImplementation(() => {});
    logger.warn("dedupe lookup failed");
    expect(spy).toHaveBeenCalledOnce();
    expect(spy.mock.calls[0][0]).toContain("[warn] dedupe lookup failed");
  });

  it("debug writes in dev (Vitest runs with DEV=true)", () => {
    const spy = vi.spyOn(console, "debug").mockImplementation(() => {});
    logger.debug("clicked");
    expect(spy).toHaveBeenCalledOnce();
    expect(spy.mock.calls[0][0]).toContain("[debug] clicked");
  });
});
