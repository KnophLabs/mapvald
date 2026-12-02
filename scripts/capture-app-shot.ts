/**
 * Captures a real screenshot of the map viewer for use in the social-share card
 * (`scripts/generate-og-image.ts`) and anywhere else we want to show the app.
 *
 *   npm run generate:shot
 *
 * It drives the actual application rather than mocking a screen: it uploads the
 * committed Vestfjorden GeoPDF fixture through the normal upload flow, opens it
 * in the viewer, and photographs the result. Slower than faking it, but the
 * image can never drift from what the app really looks like — and if the upload
 * flow breaks, this fails instead of quietly shipping a stale promo image.
 *
 * Requires the dev server on http://localhost:7090 (`npm run dev`). The output
 * PNG is committed so deploys never need a browser.
 */
import { copyFileSync, mkdirSync, rmSync } from "fs";
import { tmpdir } from "os";
import { dirname, join, resolve } from "path";
import { fileURLToPath } from "url";
import { chromium, expect, type Page } from "@playwright/test";

const currentDir = dirname(fileURLToPath(import.meta.url));
const root = resolve(currentDir, "..");

const BASE_URL = process.env.MAPVALD_URL ?? "http://localhost:7090";
const FIXTURE = resolve(root, "tests/maps/2026-01-09_(U)_GeoPDF_Vestfjorden_Water_Map.pdf");
const OUTPUT = resolve(root, "public/social/app-map.png");

/* The map's display name is the uploaded file name minus the extension, and the
 * fixture is called 2026-01-09_(U)_GeoPDF_Vestfjorden_Water_Map — accurate for a
 * test, ugly in a promo shot. Upload a copy under a human name instead of
 * renaming afterwards, so the capture exercises the ordinary upload path. */
const DISPLAY_NAME = "Vestfjorden Water Map";

/* Portrait phone, 2x — the card renders it inside a phone frame, so a tall shot
 * at retina density keeps the map legible after downscaling. */
const VIEWPORT = { width: 420, height: 900 };

/* Returns a temp copy of the fixture named for display. Caller-agnostic: the
 * temp dir is cleaned up by the OS, and the original fixture is untouched. */
const prettyNamedCopy = (): string => {
  const target = join(tmpdir(), `${DISPLAY_NAME}.pdf`);
  rmSync(target, { force: true });
  copyFileSync(FIXTURE, target);
  return target;
};

const uploadFixture = async (page: Page): Promise<void> => {
  await page.goto(`${BASE_URL}/dashboard`);
  await page.getByTestId("dashboard-upload").waitFor({ state: "visible", timeout: 60_000 });

  /* An empty library shows its own call-to-action instead of the toolbar button
   * — same branch the e2e page object makes. */
  const emptyCta = page.getByTestId("dashboard-upload-empty");
  if (await emptyCta.isVisible().catch(() => false)) {
    await emptyCta.click();
  } else {
    await page.getByTestId("dashboard-upload").click();
  }
  await page.locator("#UploadMapDialog").waitFor({ state: "visible" });
  await page.locator("#UploadMapFileInput").setInputFiles(prettyNamedCopy());

  /* Parsing a ~17 MB GeoPDF is slow, and a map without a georeference stops on
   * the manual-align step — accept it so the capture still produces something. */
  const align = page.locator("#ManualAlignDialog");
  await expect(async () => {
    if (await align.isVisible().catch(() => false)) {
      await page.getByTestId("align-save").click();
    }
    await expect(page.getByTestId("map-card")).toHaveCount(1, { timeout: 3_000 });
  }).toPass({ timeout: 180_000 });
};

const main = async (): Promise<void> => {
  mkdirSync(dirname(OUTPUT), { recursive: true });

  const browser = await chromium.launch();
  const page = await browser.newPage({
    viewport: VIEWPORT,
    deviceScaleFactor: 2,
    locale: "en-US",
  });

  /* Decide consent up front so the cookie banner is not in the photograph. */
  await page.addInitScript(() =>
    window.localStorage.setItem("mapvald.consent.analytics", "denied"),
  );

  try {
    await uploadFixture(page);

    await page.getByTestId("map-activate").first().click();
    await page.waitForURL(/\/app/, { timeout: 60_000 });
    await page.locator("#MainMapView").waitFor({ state: "visible", timeout: 60_000 });

    /* Leaflet streams basemap tiles in; without this the shot catches grey gaps. */
    await page.waitForLoadState("networkidle");
    await page.waitForTimeout(4_000);

    await page.screenshot({ path: OUTPUT });
    console.log(`Captured ${OUTPUT}`);
  } finally {
    await browser.close();
  }
};

await main();
