import { test, expect } from "@playwright/test";
import { DashboardPage } from "../helpers/page-objects/DashboardPage";
import { GEOPDF_FIXTURE } from "../config";

/* Upload flow for a real georeferenced GeoPDF. Local maps live in IndexedDB and
 * need no account. */
test.describe("Map upload", () => {
  test("uploads a GeoPDF, shows it in the library, and opens it in the viewer", async ({
    page,
  }) => {
    test.slow();
    const dash = new DashboardPage(page);
    await dash.goto();
    await expect(page.getByTestId("no-maps")).toBeVisible();

    await dash.uploadMap(GEOPDF_FIXTURE.path);

    const card = dash.cardByName(GEOPDF_FIXTURE.nameSubstring);
    await expect(card).toBeVisible();
    await expect(card.getByTestId("map-card-name")).toContainText(GEOPDF_FIXTURE.nameSubstring);

    /* Open it → the map viewer mounts the Leaflet container. */
    await card.getByTestId("map-activate").click();
    await expect(page).toHaveURL(/\/app/, { timeout: 30000 });
    await expect(page.locator("#MainMapView")).toBeVisible();
  });
});
