import { describe, it, expect, beforeEach } from "vitest";
import { renderHook, act } from "@testing-library/react";

import { useConsent } from "./useConsent";
import { CONSENT_KEY } from "@/lib/consent";

describe("useConsent", () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it("starts undecided", () => {
    const { result } = renderHook(() => useConsent());
    expect(result.current.consent).toBeNull();
  });

  it("reflects a granted decision and re-renders on change", () => {
    const { result } = renderHook(() => useConsent());

    act(() => result.current.grant());
    expect(result.current.consent).toBe("granted");
    expect(localStorage.getItem(CONSENT_KEY)).toBe("granted");

    act(() => result.current.deny());
    expect(result.current.consent).toBe("denied");
  });
});
