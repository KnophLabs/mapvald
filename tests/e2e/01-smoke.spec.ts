import { test, expect } from "@playwright/test";

/* Smoke test: the landing page renders. This is the only e2e test until the
 * real test suite is written; it exists so `npm run test:e2e` has a target to
 * list and CI tier 4 has something to flip on. */

test("landing page loads", async ({ page }) => {
  await page.goto("/");
  await expect(page).toHaveTitle(/Mapvald/i);
});
