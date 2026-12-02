import { test, expect } from "@playwright/test";
import { DashboardPage } from "../helpers/page-objects/DashboardPage";
import { GEOPDF_FIXTURE } from "../config";

/* Overlay opacity + visibility. */
test.describe("Overlay controls", () => {
  test("toggles overlay visibility and adjusts opacity", async ({ page }) => {
    test.slow();
    const dash = new DashboardPage(page);
    await dash.goto();
    await dash.uploadMap(GEOPDF_FIXTURE.path);
    await dash.cardByName(GEOPDF_FIXTURE.nameSubstring).getByTestId("map-activate").click();
    await expect(page).toHaveURL(/\/app/, { timeout: 30000 });
    await expect(page.locator("#MainMapView")).toBeVisible();

    /* Visibility toggle: aria-pressed reflects "hidden". Starts visible. */
    const visBtn = page.getByTestId("rail-overlay-visibility");
    await expect(visBtn).toHaveAttribute("aria-pressed", "false");
    await visBtn.click();
    await expect(visBtn).toHaveAttribute("aria-pressed", "true");
    await visBtn.click();
    await expect(visBtn).toHaveAttribute("aria-pressed", "false");

    /* Opacity slider starts at 75%. Nudge it down with the keyboard and assert
     * the readout changes. */
    await expect(page.getByTestId("opacity-value")).toHaveText("75%");
    await page.locator('#OpacitySlider [role="slider"]').focus();
    await page.keyboard.press("ArrowLeft");
    await expect(page.getByTestId("opacity-value")).not.toHaveText("75%");
  });
});
