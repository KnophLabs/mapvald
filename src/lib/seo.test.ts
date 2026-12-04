import { describe, it, expect } from "vitest";
import { readFileSync } from "fs";
import { resolve } from "path";

import {
  OG_IMAGE_URL,
  PUBLIC_ROUTES,
  SITE_ORIGIN,
  canonicalUrl,
  pageSeo,
  softwareApplicationJsonLd,
} from "./seo";

const readPublic = (file: string): string =>
  readFileSync(resolve(process.cwd(), "public", file), "utf8");

const contentOf = (
  meta: { name?: string; property?: string; content?: string }[],
  key: string,
): string | undefined =>
  meta.find((entry) => entry.name === key || entry.property === key)?.content;

describe("canonicalUrl", () => {
  it("keeps the root as a bare slash", () => {
    expect(canonicalUrl("/")).toBe("https://mapvald.app/");
  });

  /* A page reachable at both /how-it-works and /how-it-works/ would otherwise compete
   * with itself in the index. */
  it("normalises a trailing slash away", () => {
    expect(canonicalUrl("/how-it-works")).toBe(canonicalUrl("/how-it-works/"));
    expect(canonicalUrl("/how-it-works/")).toBe("https://mapvald.app/how-it-works");
  });

  it("is always absolute", () => {
    for (const route of PUBLIC_ROUTES) {
      expect(canonicalUrl(route).startsWith(SITE_ORIGIN)).toBe(true);
    }
  });
});

describe("pageSeo", () => {
  const page = pageSeo({
    title: "How it works — Mapvald",
    description: "Free forever on one device.",
    path: "/how-it-works",
  });

  it("emits a title, description and canonical", () => {
    expect(page.meta.find((m) => m.title)?.title).toBe("How it works — Mapvald");
    expect(contentOf(page.meta, "description")).toBe("Free forever on one device.");
    expect(page.links).toEqual([{ rel: "canonical", href: "https://mapvald.app/how-it-works" }]);
  });

  it("mirrors the description into both og and twitter", () => {
    expect(contentOf(page.meta, "og:description")).toBe("Free forever on one device.");
    expect(contentOf(page.meta, "twitter:description")).toBe("Free forever on one device.");
  });

  it("points og:url at the canonical", () => {
    expect(contentOf(page.meta, "og:url")).toBe("https://mapvald.app/how-it-works");
  });

  it("lets a page use a shorter social headline", () => {
    const withOg = pageSeo({
      title: "How Mapvald works — Local-first GeoPDF & GPX maps",
      description: "d",
      path: "/how-it-works",
      ogTitle: "How Mapvald works",
    });
    expect(withOg.meta.find((m) => m.title)?.title).toContain("Local-first");
    expect(contentOf(withOg.meta, "og:title")).toBe("How Mapvald works");
    expect(contentOf(withOg.meta, "twitter:title")).toBe("How Mapvald works");
  });

  it("marks indexable pages as such", () => {
    expect(contentOf(page.meta, "robots")).toContain("index, follow");
  });

  /* An auth-gated page has nothing to consolidate, and a canonical pointing at
   * a page crawlers are told to ignore is a contradictory signal. */
  it("noindexes gated pages and emits no canonical for them", () => {
    const gated = pageSeo({ title: "t", description: "d", path: "/settings", noindex: true });
    expect(contentOf(gated.meta, "robots")).toBe("noindex, nofollow");
    expect(gated.links).toEqual([]);
  });
});

describe("sitemap.xml", () => {
  const xml = readPublic("sitemap.xml");

  /* The generator and pageSeo read the same PUBLIC_ROUTES, so drift can only
   * happen by forgetting to re-run the generator. This is what catches that. */
  it("lists exactly the public routes", () => {
    const locs = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
    expect(locs.sort()).toEqual(PUBLIC_ROUTES.map(canonicalUrl).sort());
  });

  /* No <lastmod>: the protocol defines it as the page's modification date and we
   * have no reliable signal for that. Stamping the generation date told crawlers
   * every page changed on every re-run, and a lastmod known to be wrong gets the
   * whole sitemap's dates discounted. */
  it("omits lastmod rather than stamping the generation date", () => {
    expect(xml).not.toContain("<lastmod>");
  });

  it("never exposes an auth-gated route", () => {
    for (const gated of ["/app", "/dashboard", "/settings"]) {
      expect(xml).not.toContain(`${SITE_ORIGIN}${gated}`);
    }
  });
});

describe("robots.txt", () => {
  const robots = readPublic("robots.txt");

  it("points at the sitemap with an absolute url", () => {
    expect(robots).toContain(`Sitemap: ${SITE_ORIGIN}/sitemap.xml`);
  });

  it("disallows every route pageSeo marks noindex", () => {
    for (const gated of ["/app", "/dashboard", "/settings"]) {
      expect(robots).toContain(`Disallow: ${gated}`);
    }
  });

  /* Disallowing a public page here would quietly delist it even though the
   * sitemap still advertises it — contradictory signals, hard to spot. */
  it("does not disallow anything in the sitemap", () => {
    const disallowed = [...robots.matchAll(/^Disallow:\s*(\S+)$/gm)].map((m) => m[1]);
    for (const route of PUBLIC_ROUTES) {
      expect(disallowed).not.toContain(route);
    }
  });
});

describe("structured data", () => {
  const parsed = JSON.parse(softwareApplicationJsonLd()) as Record<string, unknown>;

  it("is valid JSON with the expected schema type", () => {
    expect(parsed["@context"]).toBe("https://schema.org");
    expect(parsed["@type"]).toBe("SoftwareApplication");
  });

  it("references the real origin and the social image", () => {
    expect(parsed.url).toBe(SITE_ORIGIN);
    expect(parsed.image).toBe(OG_IMAGE_URL);
  });

  it("names Knoph Labs with the company's own site, not the product's", () => {
    /* The publisher URL is what ties Mapvald and MatePoints to one entity;
     * pointing it at SITE_ORIGIN made the company indistinguishable from the
     * product. */
    expect(parsed.publisher).toEqual({
      "@type": "Organization",
      name: "Knoph Labs AS",
      url: "https://knophlabs.no",
    });
  });

  it("declares the free tier as a machine-readable offer", () => {
    expect(parsed.offers).toMatchObject({ "@type": "Offer", price: "0" });
  });
});
