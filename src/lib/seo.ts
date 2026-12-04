/* Single source of truth for the site's SEO surface.
 *
 * Every public route builds its `head()` from `pageSeo()` rather than hand-
 * writing meta tags, so a new page cannot silently ship without a canonical, a
 * social image or a robots directive — which is exactly how the app ended up
 * with `twitter:card: summary` and no `og:image` at all.
 *
 * `scripts/generate-sitemap.ts` imports PUBLIC_ROUTES from here too, so the
 * sitemap and the routes cannot drift apart. `src/lib/seo.test.ts` pins both. */

export const SITE_ORIGIN = "https://mapvald.app";

/* The public source repository. Mapvald is open source (MIT), so the landing
 * page and the explainer link straight to it. */
export const SOURCE_URL = "https://github.com/KnophLabs/mapvald";

/* 1200×630 — the size every platform expects. Generated from a real screenshot
 * of the map viewer by scripts/generate-og-image.ts and committed. */
export const OG_IMAGE_PATH = "/og-image.png";
export const OG_IMAGE_URL = `${SITE_ORIGIN}${OG_IMAGE_PATH}`;
export const OG_IMAGE_WIDTH = "1200";
export const OG_IMAGE_HEIGHT = "630";
export const OG_IMAGE_ALT =
  "Mapvald — a georeferenced PDF map overlaid on a live map on a phone, with a GPS position and an opacity control";

/* Indexable, publicly reachable pages. The app routes (/app, /dashboard,
 * /settings) are deliberately absent: they are noindex and must never appear
 * in the sitemap. */
export const PUBLIC_ROUTES = ["/", "/how-it-works", "/terms", "/privacy"] as const;

export type PublicRoute = (typeof PUBLIC_ROUTES)[number];

export const canonicalUrl = (path: string): string => {
  /* Canonicals must be absolute and must not vary by trailing slash, or the
   * same page competes with itself in the index. */
  if (path === "/") return `${SITE_ORIGIN}/`;
  const trimmed = path.replace(/\/+$/, "");
  return `${SITE_ORIGIN}${trimmed.startsWith("/") ? trimmed : `/${trimmed}`}`;
};

interface PageSeoInput {
  /* The <title>. Keep under ~60 characters or search results truncate it. */
  title: string;
  /* The meta description. ~150-160 characters is the useful budget. */
  description: string;
  /* Route path, e.g. "/how-it-works". Drives the canonical and og:url. */
  path: string;
  /* Shorter headline for social cards, where the full <title> reads long. */
  ogTitle?: string;
  /* Auth-gated or otherwise not for the index. Adds robots noindex and skips
   * the canonical, since there is nothing to consolidate. */
  noindex?: boolean;
}

interface HeadMeta {
  title?: string;
  name?: string;
  property?: string;
  content?: string;
}

interface HeadLink {
  rel: string;
  href: string;
}

/* Per-page tags. The globally constant ones — og:image, og:type, og:site_name,
 * twitter:card, theme-color — live in __root so they are declared once. */
export const pageSeo = ({
  title,
  description,
  path,
  ogTitle,
  noindex = false,
}: PageSeoInput): { meta: HeadMeta[]; links: HeadLink[] } => {
  const url = canonicalUrl(path);
  const social = ogTitle ?? title;

  const meta: HeadMeta[] = [
    { title },
    { name: "description", content: description },
    {
      name: "robots",
      content: noindex ? "noindex, nofollow" : "index, follow, max-image-preview:large",
    },
    { property: "og:title", content: social },
    { property: "og:description", content: description },
    { property: "og:url", content: url },
    { name: "twitter:title", content: social },
    { name: "twitter:description", content: description },
  ];

  return { meta, links: noindex ? [] : [{ rel: "canonical", href: url }] };
};

/* Structured data for the landing page. SoftwareApplication is the honest type
 * for an installable web app, and the free tier is expressed as a real Offer so
 * "free" is machine-readable rather than only in prose. */
export const softwareApplicationJsonLd = (): string =>
  JSON.stringify({
    "@context": "https://schema.org",
    "@type": "SoftwareApplication",
    name: "Mapvald",
    url: SITE_ORIGIN,
    image: OG_IMAGE_URL,
    applicationCategory: "TravelApplication",
    operatingSystem: "Web browser, iOS, Android",
    description:
      "Mapvald overlays georeferenced PDF maps on a live map with your GPS position. Maps are stored on your device, so they keep working with no signal.",
    offers: {
      "@type": "Offer",
      price: "0",
      priceCurrency: "USD",
      description: "Free and open source — unlimited local maps on your device.",
    },
    license: "https://opensource.org/licenses/MIT",
    publisher: {
      "@type": "Organization",
      name: "Knoph Labs AS",
      /* The company's own site, not this product's — it is what lets a
       * search engine tie Mapvald and MatePoints to the same publisher. */
      url: "https://knophlabs.no",
    },
  });
