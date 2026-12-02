import { describe, it, expect, vi } from "vitest";
import { act, renderHook } from "@testing-library/react";
import { usePwaInstall } from "./usePwaInstall";

type BipEvent = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
};

const makeBeforeInstallPrompt = (outcome: "accepted" | "dismissed"): BipEvent => {
  const event = new Event("beforeinstallprompt") as BipEvent;
  event.prompt = vi.fn().mockResolvedValue(undefined);
  event.userChoice = Promise.resolve({ outcome });
  return event;
};

describe("usePwaInstall", () => {
  it("is not installable until beforeinstallprompt fires", () => {
    const { result } = renderHook(() => usePwaInstall());
    expect(result.current.canInstall).toBe(false);
    act(() => {
      window.dispatchEvent(makeBeforeInstallPrompt("accepted"));
    });
    expect(result.current.canInstall).toBe(true);
  });

  it("promptInstall returns 'unavailable' when no prompt was captured", async () => {
    const { result } = renderHook(() => usePwaInstall());
    await expect(result.current.promptInstall()).resolves.toBe("unavailable");
  });

  it("promptInstall triggers the native prompt and clears it afterwards", async () => {
    const { result } = renderHook(() => usePwaInstall());
    const event = makeBeforeInstallPrompt("accepted");
    act(() => {
      window.dispatchEvent(event);
    });
    let outcome: string | undefined;
    await act(async () => {
      outcome = await result.current.promptInstall();
    });
    expect(event.prompt).toHaveBeenCalledOnce();
    expect(outcome).toBe("accepted");
    expect(result.current.canInstall).toBe(false);
  });

  it("marks installed and not installable after appinstalled", () => {
    const { result } = renderHook(() => usePwaInstall());
    act(() => {
      window.dispatchEvent(makeBeforeInstallPrompt("accepted"));
    });
    expect(result.current.canInstall).toBe(true);
    act(() => {
      window.dispatchEvent(new Event("appinstalled"));
    });
    expect(result.current.installed).toBe(true);
    expect(result.current.canInstall).toBe(false);
  });
});
