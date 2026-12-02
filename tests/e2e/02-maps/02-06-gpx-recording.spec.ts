import { test, expect } from "@playwright/test";
import { DashboardPage } from "../helpers/page-objects/DashboardPage";
import { GEOPDF_FIXTURE } from "../config";

/* GPX track recording needs a GPS fix, so we mock geolocation. It needs no
 * account — recording is open to everyone. */
test.use({
  permissions: ["geolocation"],
  geolocation: { latitude: 68.1, longitude: 14.0 },
});

test.describe("GPX track recording", () => {
  test("records a track and exports a GPX file", async ({ page }) => {
    test.slow();
    const dash = new DashboardPage(page);
    await dash.goto();
    await dash.uploadMap(GEOPDF_FIXTURE.path);
    await dash.cardByName(GEOPDF_FIXTURE.nameSubstring).getByTestId("map-activate").click();
    await expect(page.locator("#MainMapView")).toBeVisible();

    /* GPS on → first fix + marker. */
    await page.getByTestId("rail-gps").click();
    await expect(page.locator(".mapvald-gps-dot")).toBeVisible({ timeout: 30000 });

    /* Start recording, then feed a few distinct positions so the track has
     * enough points to export. */
    await page.getByTestId("rail-record-track").click();
    const path: Array<[number, number]> = [
      [68.11, 14.01],
      [68.12, 14.02],
      [68.13, 14.03],
    ];
    for (const [latitude, longitude] of path) {
      await page.context().setGeolocation({ latitude, longitude });
      await page.waitForTimeout(700);
    }

    /* Stop → triggers the GPX file download. */
    const [download] = await Promise.all([
      page.waitForEvent("download"),
      page.getByTestId("rail-record-track").click(),
    ]);
    expect(download.suggestedFilename()).toMatch(/\.gpx$/);
  });
});
