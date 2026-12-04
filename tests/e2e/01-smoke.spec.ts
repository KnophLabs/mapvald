import { test, expect } from "@playwright/test";

/* Smoke test: the landing page renders. This is the only e2e test until the
 * real test suite is written; it exists so `npm run test:e2e` has a target to
 * list and CI tier 4 has something to flip on. */

test("landing page loads", async ({ page }) => {
  await page.goto("/");
  await expect(page).toHaveTitle(/Mapvald/i);
});

test("landing page links out to MatePoints, server-rendered and self-hosted", async ({
  page,
  request,
}) => {
  /* The link must be in the HTML the server sends, not only after hydration —
     that is what a crawler that does not run JavaScript sees. */
  const html = await (await request.get("/")).text();
  expect(html).toMatch(
    /<a[^>]+href="https:\/\/matepoints\.app\/\?utm_source=mapvald[^"]*"[^>]*>MatePoints<\/a>/,
  );

  const requested: string[] = [];
  page.on("request", (req) => requested.push(new URL(req.url()).pathname));

  await page.goto("/");
  const section = page.locator("#CompanionSection");
  await expect(section).toBeVisible();

  const link = section.getByTestId("companion-link-matepoints");
  await expect(link).toHaveText("MatePoints");
  await expect(link).toHaveAttribute("href", /^https:\/\/matepoints\.app\/\?utm_source=mapvald/);
  await expect(link).toHaveAttribute("target", "_blank");

  /* The logo and the light screenshot must actually load from /public — a
     missing file would leave an empty frame and nothing else would notice. */
  await section.scrollIntoViewIfNeeded();
  for (const img of [
    section.locator('img[src="/brands/matepoints.svg"]'),
    section.getByTestId("companion-screenshot-light").locator("img"),
  ]) {
    await img.scrollIntoViewIfNeeded();
    await expect
      .poll(() => img.evaluate((el: HTMLImageElement) => el.complete && el.naturalWidth > 0))
      .toBe(true);
  }

  /* The dark copy is display:none in light mode and lazy, so it is never
     fetched: the visitor pays for one screenshot, not two. */
  expect(requested.some((path) => path.includes("leaderboard-dark"))).toBe(false);
});
