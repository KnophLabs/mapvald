import { test, expect } from "@playwright/test";
import { DashboardPage } from "../helpers/page-objects/DashboardPage";
import { GEOPDF_FIXTURE } from "../config";

/* GPS is a free feature (no account needed). We mock the browser geolocation
 * so the "you are here" marker can be asserted deterministically. */
test.use({
  permissions: ["geolocation"],
  geolocation: { latitude: 68.1, longitude: 14.0 },
});

test.describe("GPS position", () => {
  test("toggling GPS shows the location marker and enables center-on-me", async ({ page }) => {
    test.slow();
    const dash = new DashboardPage(page);
    await dash.goto();
    await dash.uploadMap(GEOPDF_FIXTURE.path);
    await dash.cardByName(GEOPDF_FIXTURE.nameSubstring).getByTestId("map-activate").click();
    await expect(page).toHaveURL(/\/app/, { timeout: 30000 });
    await expect(page.locator("#MainMapView")).toBeVisible();

    /* Center-on-me stays disabled until we have a fix. */
    await expect(page.getByTestId("rail-center-on-me")).toBeDisabled();

    await page.getByTestId("rail-gps").click();

    /* The pulsing marker is drawn on the GPS layer once a position arrives. */
    await expect(page.locator(".mapvald-gps-dot")).toBeVisible({ timeout: 30000 });
    await expect(page.getByTestId("rail-center-on-me")).toBeEnabled();
  });
});
