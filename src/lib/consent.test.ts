import { describe, it, expect, afterEach, beforeEach, vi } from "vitest";

import {
  CONSENT_KEY,
  getConsent,
  setConsent,
  subscribeConsent,
  openConsentSettings,
  subscribeConsentOpen,
} from "./consent";

describe("consent store", () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it("reads null until a choice is stored", () => {
    expect(getConsent()).toBeNull();
  });

  it("persists and reads back a granted/denied decision", () => {
    setConsent("granted");
    expect(getConsent()).toBe("granted");
    expect(localStorage.getItem(CONSENT_KEY)).toBe("granted");

    setConsent("denied");
    expect(getConsent()).toBe("denied");
  });

  it("ignores a corrupted stored value", () => {
    localStorage.setItem(CONSENT_KEY, "maybe");
    expect(getConsent()).toBeNull();
  });

  it("notifies in-tab subscribers when the decision changes", () => {
    const listener = vi.fn();
    const unsubscribe = subscribeConsent(listener);

    setConsent("granted");
    expect(listener).toHaveBeenCalledTimes(1);

    unsubscribe();
    setConsent("denied");
    expect(listener).toHaveBeenCalledTimes(1);
  });

  it("reacts to the storage event from another tab, keyed on our key", () => {
    const listener = vi.fn();
    subscribeConsent(listener);

    window.dispatchEvent(new StorageEvent("storage", { key: CONSENT_KEY }));
    expect(listener).toHaveBeenCalledTimes(1);

    /* An unrelated key must not wake us up. */
    window.dispatchEvent(new StorageEvent("storage", { key: "something.else" }));
    expect(listener).toHaveBeenCalledTimes(1);
  });

  it("emits an open event so the banner can be re-shown", () => {
    const listener = vi.fn();
    const unsubscribe = subscribeConsentOpen(listener);

    openConsentSettings();
    expect(listener).toHaveBeenCalledTimes(1);

    unsubscribe();
    openConsentSettings();
    expect(listener).toHaveBeenCalledTimes(1);
  });
});

describe("consent store — storage unavailable", () => {
  /* Private mode / blocked storage makes localStorage throw. Before the session
   * fallback, getConsent() stayed null after a click, so the banner's
   * `consent === null` visibility test never flipped and the visitor could not
   * dismiss it — and AnalyticsGate never saw the "denied" it was told to honour. */
  const breakStorage = (): void => {
    vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => {
      throw new DOMException("denied", "SecurityError");
    });
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new DOMException("denied", "SecurityError");
    });
  };

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("still reads back a decision made this session", async () => {
    vi.resetModules();
    const consent = await import("./consent");
    breakStorage();

    expect(consent.getConsent()).toBeNull();

    consent.setConsent("denied");
    expect(consent.getConsent()).toBe("denied");

    consent.setConsent("granted");
    expect(consent.getConsent()).toBe("granted");
  });

  it("still notifies subscribers when the write fails", async () => {
    vi.resetModules();
    const consent = await import("./consent");
    breakStorage();

    const listener = vi.fn();
    const unsubscribe = consent.subscribeConsent(listener);
    consent.setConsent("granted");
    expect(listener).toHaveBeenCalledTimes(1);
    unsubscribe();
  });

  it("prefers readable localStorage over the session fallback", async () => {
    vi.resetModules();
    const consent = await import("./consent");

    consent.setConsent("granted");
    /* Another tab clears the key; storage is readable, so it wins. */
    localStorage.clear();
    expect(consent.getConsent()).toBeNull();
  });
});

describe("consent store — writes fail but reads work", () => {
  /* Safari private mode has historically allowed getItem while setItem throws.
   * The catch-only fallback missed this: getConsent() read the (stale or absent)
   * stored value instead of the choice just made, so the banner reappeared and
   * a "denied" click never reached the gate. */
  afterEach(() => {
    vi.restoreAllMocks();
  });

  const breakWritesOnly = (): void => {
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new DOMException("quota", "QuotaExceededError");
    });
  };

  it("honours the decision when only setItem throws", async () => {
    vi.resetModules();
    const consent = await import("./consent");
    breakWritesOnly();

    consent.setConsent("denied");
    /* localStorage is still readable and still empty — the in-memory value wins. */
    expect(localStorage.getItem(consent.CONSENT_KEY)).toBeNull();
    expect(consent.getConsent()).toBe("denied");
  });

  it("does not resurrect a stale stored value after a failed write", async () => {
    vi.resetModules();
    const consent = await import("./consent");
    localStorage.setItem(consent.CONSENT_KEY, "granted");
    breakWritesOnly();

    consent.setConsent("denied");
    /* The stored "granted" is now unreachable-stale; the new choice must win. */
    expect(consent.getConsent()).toBe("denied");
  });

  it("still notifies subscribers when the write fails", async () => {
    vi.resetModules();
    const consent = await import("./consent");
    breakWritesOnly();

    const listener = vi.fn();
    const unsubscribe = consent.subscribeConsent(listener);
    consent.setConsent("granted");
    expect(listener).toHaveBeenCalledTimes(1);
    unsubscribe();
  });
});
