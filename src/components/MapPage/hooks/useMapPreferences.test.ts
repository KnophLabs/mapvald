import { describe, it, expect, beforeEach } from "vitest";
import { renderHook, act } from "@testing-library/react";

import { useMapPreferences, OPACITY_KEY, VISIBLE_KEY } from "./useMapPreferences";

beforeEach(() => {
  window.localStorage.clear();
});

describe("useMapPreferences", () => {
  it("starts at 75% with the overlay showing", () => {
    const { result } = renderHook(() => useMapPreferences());
    expect(result.current.opacity).toBe(0.75);
    expect(result.current.overlayVisible).toBe(true);
  });

  it("restores the stored values on the first render, not after one", () => {
    /* Read in the initialiser rather than an effect: an effect would paint 75%
       and then jump to the stored value on the next frame. */
    window.localStorage.setItem(OPACITY_KEY, "0.4");
    window.localStorage.setItem(VISIBLE_KEY, "0");

    const { result } = renderHook(() => useMapPreferences());
    expect(result.current.opacity).toBe(0.4);
    expect(result.current.overlayVisible).toBe(false);
  });

  it("persists a change", () => {
    const { result } = renderHook(() => useMapPreferences());

    act(() => result.current.setOpacity(0.2));
    expect(window.localStorage.getItem(OPACITY_KEY)).toBe("0.2");

    act(() => result.current.setOverlayVisible(false));
    expect(window.localStorage.getItem(VISIBLE_KEY)).toBe("0");
  });

  it("accepts an updater for visibility, so a toggle cannot race itself", () => {
    const { result } = renderHook(() => useMapPreferences());
    act(() => result.current.setOverlayVisible((visible) => !visible));
    expect(result.current.overlayVisible).toBe(false);
  });

  it.each([
    ["not a number", "abc"],
    ["above the range", "1.5"],
    ["below the range", "-0.2"],
  ])("falls back to the default when the stored opacity is %s", (_label, stored) => {
    /* A corrupted value must not render the map invisible or throw. */
    window.localStorage.setItem(OPACITY_KEY, stored);
    const { result } = renderHook(() => useMapPreferences());
    expect(result.current.opacity).toBe(0.75);
  });

  it("treats any non-'0' visibility value as visible", () => {
    /* Fails towards showing the map the user just opened. */
    window.localStorage.setItem(VISIBLE_KEY, "banana");
    const { result } = renderHook(() => useMapPreferences());
    expect(result.current.overlayVisible).toBe(true);
  });
});
