import { test, expect } from "@playwright/test";
import { DashboardPage } from "../helpers/page-objects/DashboardPage";
import { GPX_FIXTURE } from "../config";

/* GPX import: a GPX track is a first-class map alongside GeoPDFs — same library,
 * and overlay.
 *
 * OSM tiles are blocked in these tests so the thumbnail uses its offline
 * "paper" fallback — deterministic and network-independent. Card/overlay
 * behaviour doesn't depend on the thumbnail content either way. */
test.describe("GPX import", () => {
  test.beforeEach(async ({ page }) => {
    await page.route("**/tile.openstreetmap.org/**", (r) => r.abort());
  });

  test("uploads a GPX track (no align step) and opens it in the viewer", async ({ page }) => {
    test.slow();
    const dash = new DashboardPage(page);
    await dash.goto();
    await expect(page.getByTestId("no-maps")).toBeVisible();

    /* GPX always has coordinates → it persists directly, never opening the
       manual-align dialog. */
    await dash.uploadMap(GPX_FIXTURE.path);
    await expect(page.locator("#ManualAlignDialog")).toHaveCount(0);

    const card = dash.cardByName(GPX_FIXTURE.nameSubstring);
    await expect(card).toBeVisible();

    await card.getByTestId("map-activate").click();
    await expect(page).toHaveURL(/\/app/, { timeout: 30000 });
    await expect(page.locator("#MainMapView")).toBeVisible();
  });
});
