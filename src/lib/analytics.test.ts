import { describe, it, expect, afterEach, vi } from "vitest";

/* analytics.ts reads VITE_GA_MEASUREMENT_ID once at module load, so each test
 * stubs the env and re-imports a fresh module instance. */
const importFresh = async (id?: string) => {
  vi.resetModules();
  if (id === undefined) vi.stubEnv("VITE_GA_MEASUREMENT_ID", "");
  else vi.stubEnv("VITE_GA_MEASUREMENT_ID", id);
  return import("./analytics");
};

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllEnvs();
  document.head.replaceChildren();
  delete window.gtag;
  delete window.dataLayer;
});

describe("analytics — not configured", () => {
  it("reports unconfigured and loads nothing", async () => {
    const analytics = await importFresh(undefined);
    expect(analytics.isAnalyticsConfigured()).toBe(false);
    expect(analytics.getMeasurementId()).toBe("");

    analytics.loadAnalytics();
    expect(document.querySelector("script[src*='googletagmanager']")).toBeNull();
    expect(window.gtag).toBeUndefined();
  });

  it("treats a whitespace-only id as unconfigured", async () => {
    const analytics = await importFresh("   ");
    expect(analytics.isAnalyticsConfigured()).toBe(false);
  });
});

describe("analytics — configured", () => {
  it("injects gtag.js once and configures the id with anonymised IP", async () => {
    const analytics = await importFresh("G-TEST123");
    expect(analytics.isAnalyticsConfigured()).toBe(true);

    analytics.loadAnalytics();
    analytics.loadAnalytics(); // second call must not add a second script

    const scripts = document.querySelectorAll("script[src*='googletagmanager']");
    expect(scripts).toHaveLength(1);
    expect(scripts[0]?.getAttribute("src")).toContain("id=G-TEST123");
    expect(typeof window.gtag).toBe("function");

    /* js + config pushed to the dataLayer, config carrying anonymize_ip. */
    const configCall = window.dataLayer?.find((args) => args[0] === "config");
    expect(configCall).toBeTruthy();
    expect(configCall?.[1]).toBe("G-TEST123");
    expect(configCall?.[2]).toMatchObject({ anonymize_ip: true });
  });

  it("sets the gtag kill switch when consent is withdrawn", async () => {
    const analytics = await importFresh("G-TEST123");
    analytics.loadAnalytics();
    expect(window["ga-disable-G-TEST123"]).toBe(false);

    analytics.disableAnalytics();
    expect(window["ga-disable-G-TEST123"]).toBe(true);
  });
});

describe("gaCookieDomains", () => {
  /* Deleting a GA cookie needs the exact domain it was set on. GA scopes _ga to
   * the registrable domain, which is not "the last two labels" — getting this
   * wrong leaves an identifier alive after the visitor withdraws consent. */
  it("covers every parent domain, including multi-part TLDs", async () => {
    const { gaCookieDomains } = await importFresh("G-TEST123");

    const domains = gaCookieDomains("www.example.co.uk");
    expect(domains).toContain(".example.co.uk");
    expect(domains).toContain(".www.example.co.uk");
    expect(domains).toContain(".co.uk");
    /* A bare TLD is not a usable cookie domain, so it is never emitted alone. */
    expect(domains).not.toContain("uk");
    expect(domains).not.toContain(".uk");
  });

  it("emits the host and its parent for a plain two-label domain", async () => {
    const { gaCookieDomains } = await importFresh("G-TEST123");
    expect(gaCookieDomains("mapvald.no")).toEqual(["mapvald.no", ".mapvald.no"]);
  });

  it("emits nothing for hosts that cannot carry a domain-scoped cookie", async () => {
    const { gaCookieDomains } = await importFresh("G-TEST123");

    /* Previously "127.0.0.1" produced the nonsense domain ".0.1". */
    expect(gaCookieDomains("127.0.0.1")).toEqual([]);
    expect(gaCookieDomains("[::1]")).toEqual([]);
    expect(gaCookieDomains("localhost")).toEqual([]);
  });
});

describe("disableAnalytics — cookie clearing", () => {
  it("expires GA cookies host-only and on every candidate domain", async () => {
    const analytics = await importFresh("G-TEST123");
    const written: string[] = [];
    const spy = vi
      .spyOn(document, "cookie", "set")
      .mockImplementation((value: string) => void written.push(value));
    vi.spyOn(document, "cookie", "get").mockReturnValue("_ga=GA1.1.x; _gid=GA1.2.y; other=keep");

    analytics.disableAnalytics();
    spy.mockRestore();

    const gaWrites = written.filter((entry) => entry.startsWith("_ga="));
    /* Host-only delete, plus one per candidate domain. */
    expect(gaWrites.some((entry) => !entry.includes("domain="))).toBe(true);
    expect(gaWrites.every((entry) => entry.includes("expires=Thu, 01 Jan 1970"))).toBe(true);
    expect(written.some((entry) => entry.startsWith("_gid="))).toBe(true);
    /* A non-GA cookie is left alone. */
    expect(written.some((entry) => entry.startsWith("other="))).toBe(false);
  });
});

describe("isGaCookieName", () => {
  /* A loose /^_ga|^_gid/ also matched unrelated cookies that merely start the
   * same way, so withdrawing consent deleted visitor data we never set. */
  it("matches exactly GA's own cookies", async () => {
    const { isGaCookieName } = await importFresh("G-TEST123");
    expect(isGaCookieName("_ga")).toBe(true);
    expect(isGaCookieName("_ga_ABC123")).toBe(true);
    expect(isGaCookieName("_ga_X-1")).toBe(true);
    expect(isGaCookieName("_gid")).toBe(true);
  });

  it("leaves lookalike cookies alone", async () => {
    const { isGaCookieName } = await importFresh("G-TEST123");
    for (const name of ["_game_session", "_gauge", "_gidget", "_gat", "_ga-thing", "ga", ""]) {
      expect(isGaCookieName(name)).toBe(false);
    }
  });
});

describe("disableAnalytics — lookalike cookies", () => {
  it("expires GA cookies but never a cookie that merely starts with _ga", async () => {
    const analytics = await importFresh("G-TEST123");
    const written: string[] = [];
    vi.spyOn(document, "cookie", "set").mockImplementation(
      (value: string) => void written.push(value),
    );
    vi.spyOn(document, "cookie", "get").mockReturnValue(
      "_ga=GA1.1.x; _ga_ABC123=GS1.1; _gid=GA1.2.y; _game_session=keepme; _gauge=keepme",
    );

    analytics.disableAnalytics();

    expect(written.some((entry) => entry.startsWith("_ga="))).toBe(true);
    expect(written.some((entry) => entry.startsWith("_ga_ABC123="))).toBe(true);
    expect(written.some((entry) => entry.startsWith("_gid="))).toBe(true);
    /* The regression: these are not ours and must survive a withdrawal. */
    expect(written.some((entry) => entry.startsWith("_game_session="))).toBe(false);
    expect(written.some((entry) => entry.startsWith("_gauge="))).toBe(false);
  });
});

describe("dataLayer command shape", () => {
  /* The bug this exists to prevent: pushing a rest-parameter Array instead of an
   * `arguments` object. gtag.js only treats real `arguments` entries as commands,
   * so an Array loads the tag and sends nothing — silently. Asserting the
   * <script> tag exists (as the older test does) cannot catch it; asserting the
   * entry TYPE can. Verified against production, where the tag was present and
   * /g/collect fired zero times. */
  it("pushes arguments objects, not arrays", async () => {
    const analytics = await importFresh("G-TEST123");
    analytics.loadAnalytics();

    const kinds = (window.dataLayer ?? []).map((entry) => Object.prototype.toString.call(entry));
    expect(kinds.length).toBeGreaterThan(0);
    expect(kinds.every((kind) => kind === "[object Arguments]")).toBe(true);
    expect(kinds).not.toContain("[object Array]");
  });

  it("still carries the js and config commands in order", async () => {
    const analytics = await importFresh("G-TEST123");
    analytics.loadAnalytics();

    const entries = (window.dataLayer ?? []).map((entry) =>
      Array.from(entry as ArrayLike<unknown>),
    );
    /* The consent default leads; js and config follow it. */
    expect(entries[1]?.[0]).toBe("js");
    const config = entries.find((entry) => entry[0] === "config");
    expect(config?.[1]).toBe("G-TEST123");
    expect(config?.[2]).toMatchObject({ anonymize_ip: true });
  });

  /* The second call takes the `scriptInjected` branch and re-affirms consent
   * instead of injecting again. Asserting only the entry SHAPE could not see
   * that: the js/config entries from the first call already satisfy it, so the
   * test passed whether or not the second call did anything. Assert the command
   * it is actually named for. */
  it("re-affirms consent as an arguments object on a second load", async () => {
    const analytics = await importFresh("G-TEST123");
    analytics.loadAnalytics();
    const afterFirst = (window.dataLayer ?? []).length;

    analytics.loadAnalytics();
    const entries = window.dataLayer ?? [];

    expect(entries.length).toBe(afterFirst + 1);
    const last = entries[entries.length - 1];
    expect(Object.prototype.toString.call(last)).toBe("[object Arguments]");
    expect(Array.from(last as ArrayLike<unknown>)).toEqual([
      "consent",
      "update",
      { analytics_storage: "granted" },
    ]);
    /* And no second <script> — the branch exists to avoid exactly that. */
    expect(document.querySelectorAll("script[src*='googletagmanager']")).toHaveLength(1);
  });
});

describe("consent defaults", () => {
  /* gtag.js applies dataLayer entries in order, so a `config` landing before
   * these denials would ignore them for that hit — silently. Asserting the
   * block exists is not enough; assert it comes FIRST. */
  it("sends a consent default before config, with the advertising signals denied", async () => {
    const analytics = await importFresh("G-TEST123");
    analytics.loadAnalytics();

    const entries = (window.dataLayer ?? []).map((entry) =>
      Array.from(entry as ArrayLike<unknown>),
    );
    const consentIndex = entries.findIndex(
      (entry) => entry[0] === "consent" && entry[1] === "default",
    );
    const configIndex = entries.findIndex((entry) => entry[0] === "config");

    expect(consentIndex).toBeGreaterThanOrEqual(0);
    expect(configIndex).toBeGreaterThan(consentIndex);
    expect(entries[consentIndex]?.[2]).toEqual({
      analytics_storage: "granted",
      ad_storage: "denied",
      ad_user_data: "denied",
      ad_personalization: "denied",
      ads_data_redaction: true,
    });
  });
});

/* The reported bug: rejecting analytics left gtag.js in <head> and
 * window.gtag callable. The kill switch alone stops the hits, but "the tag is
 * still on the page" is what a visitor actually sees in DevTools. */
describe("disableAnalytics — taking the tag off the page", () => {
  it("removes the script and window.gtag, and sends a denied consent update", async () => {
    const analytics = await importFresh("G-TEST123");
    analytics.loadAnalytics();
    expect(document.querySelector("script[src*='googletagmanager']")).not.toBeNull();
    const hrefBefore = window.location.href;

    analytics.disableAnalytics();

    expect(document.querySelector("script[src*='googletagmanager']")).toBeNull();
    expect(window.gtag).toBeUndefined();
    expect(window["ga-disable-G-TEST123"]).toBe(true);

    const entries = window.dataLayer ?? [];
    const last = entries[entries.length - 1];
    expect(Object.prototype.toString.call(last)).toBe("[object Arguments]");
    expect(Array.from(last as ArrayLike<unknown>)).toEqual([
      "consent",
      "update",
      { analytics_storage: "denied" },
    ]);

    /* No reload. Withdrawal must not yank the page out from under somebody who
     * just changed a setting. */
    expect(window.location.href).toBe(hrefBefore);
  });

  /* gtag.js captured window.dataLayer at load and works off its own reference.
   * Deleting the global would not take it away from the script — it would only
   * guarantee a later re-grant pushes into a different array nothing watches. */
  it("leaves the dataLayer queue gtag.js is already reading", async () => {
    const analytics = await importFresh("G-TEST123");
    analytics.loadAnalytics();
    const queue = window.dataLayer;

    analytics.disableAnalytics();

    expect(window.dataLayer).toBe(queue);
  });

  it("pushes no consent update when gtag never loaded in this session", async () => {
    const analytics = await importFresh("G-TEST123");

    analytics.disableAnalytics();

    expect(window["ga-disable-G-TEST123"]).toBe(true);
    /* Nothing is reading a queue, so none should have been conjured. */
    expect(window.dataLayer).toBeUndefined();
  });

  /* Cookies outlive the page session that set them: somebody who accepted
   * yesterday, closed the tab and withdraws today has _ga on disk while gtag
   * never loaded here. Gating the sweep on "did GA boot just now" left them. */
  it("clears GA cookies even when gtag never loaded in this session", async () => {
    const analytics = await importFresh("G-TEST123");
    const written: string[] = [];
    vi.spyOn(document, "cookie", "set").mockImplementation(
      (value: string) => void written.push(value),
    );
    vi.spyOn(document, "cookie", "get").mockReturnValue("_ga=GA1.1.x; _ga_ABC123=GS1.1");

    analytics.disableAnalytics();

    expect(written.some((entry) => entry.startsWith("_ga="))).toBe(true);
    expect(written.some((entry) => entry.startsWith("_ga_ABC123="))).toBe(true);
  });
});

describe("re-granting after a withdrawal", () => {
  it("re-enables in place: gtag restored, kill switch off, same queue", async () => {
    const analytics = await importFresh("G-TEST123");
    analytics.loadAnalytics();
    const queue = window.dataLayer;
    analytics.disableAnalytics();

    analytics.loadAnalytics();

    expect(typeof window.gtag).toBe("function");
    expect(window["ga-disable-G-TEST123"]).toBe(false);
    expect(window.dataLayer).toBe(queue);

    const entries = window.dataLayer ?? [];
    expect(Array.from(entries[entries.length - 1] as ArrayLike<unknown>)).toEqual([
      "consent",
      "update",
      { analytics_storage: "granted" },
    ]);
  });

  /* Re-granting is a re-enable, never a re-injection. gtag.js has executed in
   * this page and cannot be un-executed, so a fresh <script> would give two
   * instances reading two queues and double-counting every hit. The node stays
   * gone — the kill switch, not the element, is what governs measurement. */
  it("never injects a second gtag.js", async () => {
    const analytics = await importFresh("G-TEST123");
    analytics.loadAnalytics();
    analytics.disableAnalytics();

    analytics.loadAnalytics();

    expect(document.querySelectorAll("script[src*='googletagmanager']")).toHaveLength(0);
  });
});
