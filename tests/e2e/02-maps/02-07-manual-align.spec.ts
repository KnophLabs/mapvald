import { test, expect } from "@playwright/test";
import path from "path";
import { fileURLToPath } from "url";
import { DashboardPage } from "../helpers/page-objects/DashboardPage";

/* A PDF with no embedded georeferencing must fall back to the manual-align
 * dialog. Uses a tiny generated plain PDF committed under tests/maps/. */
const dir = path.dirname(fileURLToPath(import.meta.url));
const PLAIN_PDF = path.join(dir, "..", "..", "maps", "plain.pdf");

test.describe("Manual alignment", () => {
  test("a non-georeferenced PDF opens the align dialog and saves", async ({ page }) => {
    test.slow();
    const dash = new DashboardPage(page);
    await dash.goto();
    await expect(page.getByTestId("no-maps")).toBeVisible();

    await page.getByTestId("dashboard-upload-empty").click();
    await page.locator("#UploadMapDialog").waitFor({ state: "visible" });
    await page.locator("#UploadMapFileInput").setInputFiles(PLAIN_PDF);

    /* No georeferencing → the manual-align dialog appears. */
    await expect(page.locator("#ManualAlignDialog")).toBeVisible({ timeout: 120000 });
    await page.getByTestId("align-save").click();

    /* Confirming the alignment saves the map into the local library. */
    await expect(dash.mapCards()).toHaveCount(1);
  });
});
