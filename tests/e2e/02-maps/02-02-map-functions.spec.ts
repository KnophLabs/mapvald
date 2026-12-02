import { test, expect } from "@playwright/test";
import { DashboardPage } from "../helpers/page-objects/DashboardPage";
import { GEOPDF_FIXTURE } from "../config";

/* Library management: rename + delete (local IndexedDB maps). */
test.describe("Map library functions", () => {
  test("renames a map", async ({ page }) => {
    test.slow();
    const dash = new DashboardPage(page);
    await dash.goto();
    await dash.uploadMap(GEOPDF_FIXTURE.path);
    await expect(dash.cardByName(GEOPDF_FIXTURE.nameSubstring)).toBeVisible();

    await dash.rename(GEOPDF_FIXTURE.nameSubstring, "Renamed Test Map");

    await expect(dash.cardByName("Renamed Test Map")).toBeVisible();
    await expect(dash.cardByName(GEOPDF_FIXTURE.nameSubstring)).toHaveCount(0);
  });

  test("deletes a map", async ({ page }) => {
    test.slow();
    const dash = new DashboardPage(page);
    await dash.goto();
    await dash.uploadMap(GEOPDF_FIXTURE.path);
    await expect(dash.cardByName(GEOPDF_FIXTURE.nameSubstring)).toBeVisible();

    await dash.deleteMap(GEOPDF_FIXTURE.nameSubstring);

    await expect(dash.mapCards()).toHaveCount(0);
    await expect(page.getByTestId("no-maps")).toBeVisible();
  });
});
