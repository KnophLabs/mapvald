/**
 * Writes `public/sitemap.xml` from the route list in `src/lib/seo.ts`.
 *
 *   npm run generate:sitemap
 *
 * The route list is shared with the app's `pageSeo()` helper, so the sitemap
 * cannot list a page the app does not serve, or miss one it does.
 * `src/lib/seo.test.ts` cross-checks the committed file against the list.
 *
 * Deliberately no <lastmod>. The protocol defines it as the date the PAGE last
 * changed, and we have no reliable signal for that — stamping the generation
 * date would tell crawlers every page changed whenever anyone re-ran this, and
 * a lastmod known to be wrong is worse than none, because search engines
 * discount the whole sitemap's dates once they stop trusting them. Add it back
 * only alongside a real per-route content date.
 */
import { writeFileSync } from "fs";
import { dirname, resolve } from "path";
import { fileURLToPath } from "url";

import { PUBLIC_ROUTES, SITE_ORIGIN, canonicalUrl } from "../src/lib/seo";

const currentDir = dirname(fileURLToPath(import.meta.url));
const OUTPUT = resolve(currentDir, "..", "public/sitemap.xml");

/* The landing page is the entry point; the rest are supporting pages. */
const priorityFor = (route: string): string => (route === "/" ? "1.0" : "0.7");
const changefreqFor = (route: string): string => (route === "/" ? "weekly" : "monthly");

const urls = PUBLIC_ROUTES.map(
  (route) => `  <url>
    <loc>${canonicalUrl(route)}</loc>
    <changefreq>${changefreqFor(route)}</changefreq>
    <priority>${priorityFor(route)}</priority>
  </url>`,
).join("\n");

const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls}
</urlset>
`;

writeFileSync(OUTPUT, xml, "utf8");
console.log(`Generated ${OUTPUT} with ${PUBLIC_ROUTES.length} urls for ${SITE_ORIGIN}`);
