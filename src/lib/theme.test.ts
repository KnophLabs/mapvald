import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";

import { Theme } from "@/types/Theme.types";

/* theme.ts keeps module-level fallback state (sessionTheme, storageWriteFailed)
 * that survives between cases and would let a storage-failure test poison every
 * case after it. Each case therefore resets the registry and imports a fresh
 * copy, per the trap documented in wiki/Testing.md. */
const freshModule = async (): Promise<typeof import("@/lib/theme")> => {
  vi.resetModules();
  return import("@/lib/theme");
};

/* The global setup mocks matchMedia to always report `matches: false`, so the
 * system-preference paths are unreachable without replacing it.
 *
 * `matches` is a getter over a mutable flag rather than a fixed value: the store
 * calls matchMedia once at subscribe time and holds that MediaQueryList, so
 * swapping the whole mock mid-test would strand the listener on the old object
 * and an OS change could never be delivered. Flipping the flag instead mirrors
 * what the browser actually does to a live query. */
let prefersDark = false;
let systemChangeListener: (() => void) | undefined;

const installMatchMedia = (): void => {
  prefersDark = false;
  systemChangeListener = undefined;
  Object.defineProperty(window, "matchMedia", {
    writable: true,
    value: vi.fn().mockImplementation((query: string) => ({
      get matches(): boolean {
        return prefersDark;
      },
      media: query,
      addEventListener: (_event: string, listener: () => void): void => {
        systemChangeListener = listener;
      },
      removeEventListener: (): void => {
        systemChangeListener = undefined;
      },
      addListener: vi.fn(),
      removeListener: vi.fn(),
      dispatchEvent: vi.fn(),
    })),
  });
};

/* Flip the OS preference and deliver the change to whoever is listening. */
const setSystemDark = (value: boolean): void => {
  prefersDark = value;
  systemChangeListener?.();
};

beforeEach(() => {
  window.localStorage.clear();
  document.documentElement.classList.remove("dark");
  installMatchMedia();
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe("theme store", () => {
  it("follows the system when nothing has been chosen", async () => {
    prefersDark = true;
    const { getTheme, getStoredTheme } = await freshModule();

    expect(getStoredTheme()).toBeUndefined();
    expect(getTheme()).toBe(Theme.Dark);
  });

  it("prefers an explicit choice over the system preference", async () => {
    /* The case that matters: someone on a dark-mode laptop who picked light
     * meant it, and must not be overridden on the next load. */
    prefersDark = true;
    const { setTheme, getTheme } = await freshModule();

    setTheme(Theme.Light);

    expect(getTheme()).toBe(Theme.Light);
    expect(window.localStorage.getItem("mapvald.theme")).toBe("light");
  });

  it("puts the dark class on the document element and takes it off again", async () => {
    const { setTheme } = await freshModule();

    setTheme(Theme.Dark);
    expect(document.documentElement.classList.contains("dark")).toBe(true);

    setTheme(Theme.Light);
    expect(document.documentElement.classList.contains("dark")).toBe(false);
  });

  it("ignores a stored value that is not a theme", async () => {
    window.localStorage.setItem("mapvald.theme", "chartreuse");
    const { getStoredTheme, getTheme } = await freshModule();

    expect(getStoredTheme()).toBeUndefined();
    expect(getTheme()).toBe(Theme.Light);
  });

  it("follows the OS flipping to dark while no choice is stored", async () => {
    const { subscribeTheme } = await freshModule();
    const listener = vi.fn();
    subscribeTheme(listener);

    /* The OS switches to dark after the subscription is live. */
    setSystemDark(true);

    expect(listener).toHaveBeenCalled();
    expect(document.documentElement.classList.contains("dark")).toBe(true);
  });

  it("stops following the OS once a choice has been made", async () => {
    const { subscribeTheme, setTheme } = await freshModule();
    const listener = vi.fn();
    subscribeTheme(listener);

    setTheme(Theme.Light);
    listener.mockClear();

    /* The OS goes dark, but the visitor has already asked for light. */
    setSystemDark(true);

    expect(listener).not.toHaveBeenCalled();
    expect(document.documentElement.classList.contains("dark")).toBe(false);
  });

  it("honours the choice for this session when localStorage cannot be written", async () => {
    /* Private mode and blocked storage throw on setItem. Without the in-memory
     * fallback the next read reports "nothing chosen", so the toggle would
     * spring back to the system theme the moment anything re-read it. */
    const { setTheme, getTheme } = await freshModule();
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new Error("QuotaExceededError");
    });

    setTheme(Theme.Dark);

    expect(getTheme()).toBe(Theme.Dark);
    expect(document.documentElement.classList.contains("dark")).toBe(true);
  });

  it("notifies subscribers when another tab changes the theme", async () => {
    const { subscribeTheme } = await freshModule();
    const listener = vi.fn();
    subscribeTheme(listener);

    window.dispatchEvent(new StorageEvent("storage", { key: "mapvald.theme" }));
    expect(listener).toHaveBeenCalledTimes(1);

    /* An unrelated key must not wake it. */
    window.dispatchEvent(new StorageEvent("storage", { key: "mapvald.locale" }));
    expect(listener).toHaveBeenCalledTimes(1);
  });

  it("detaches every listener on unsubscribe", async () => {
    const { subscribeTheme, setTheme } = await freshModule();
    const listener = vi.fn();

    const unsubscribe = subscribeTheme(listener);
    unsubscribe();
    setTheme(Theme.Dark);

    expect(listener).not.toHaveBeenCalled();
  });
});
