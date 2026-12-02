import { test, expect } from "@playwright/test";
import * as fs from "node:fs/promises";
import * as os from "node:os";
import path from "node:path";
import { DashboardPage } from "../helpers/page-objects/DashboardPage";
import { buildGeoPdf, MOSBUKTA } from "../../helpers/geopdf-fixture";

/* MAP-19: a GeoPDF page that crops a taller map frame must not be stretched north.
 *
 * The integration suite covers byte→bounds under Node; this spec covers the half
 * it can't — the real browser pipeline (pdf.js viewport + canvas tiling), where
 * the page's view box is what actually gets rasterised. The bounds asserted here
 * are the ones the overlay is ultimately placed with, read back from the store
 * the app persists to.
 *
 * Uses the real Mosbukta sheet's georeferencing rebuilt at a few KB, so the repo
 * doesn't carry a second 22 MB fixture. */

const MAP_NAME = "mosbukta-crop";

/* Bounds the app should persist, derived from ISO 32000-2 semantics rather than
 * from our own implementation (see tests/integration/geopdf-georef.test.ts). */
const EXPECTED = {
  north: 58.841711009281,
  south: 58.797041865779,
  east: 8.899931059948,
  west: 8.778619569596,
};

/* What the pre-fix parser produced: the raw max of GPTS, ~463 m too far north. */
const RAW_GPTS_NORTH = 58.84587355320423;

interface StoredBounds {
  north: number;
  south: number;
  east: number;
  west: number;
}

/* Reads the imported map's bounds out of the app's own store (idb-keyval writes
 * to the default "keyval-store" DB under a "mapvald.map.*" key). */
const readStoredBounds = async (page: import("@playwright/test").Page): Promise<StoredBounds> =>
  page.evaluate(
    () =>
      new Promise<StoredBounds>((resolve, reject) => {
        const req = indexedDB.open("keyval-store");
        req.onerror = (): void => reject(new Error("could not open keyval-store"));
        req.onsuccess = (): void => {
          const db = req.result;
          const store = db.transaction("keyval", "readonly").objectStore("keyval");
          const all = store.openCursor();
          const found: StoredBounds[] = [];
          all.onsuccess = (): void => {
            const cursor = all.result;
            if (cursor) {
              if (String(cursor.key).startsWith("mapvald.map.")) {
                const value = cursor.value as { bounds?: StoredBounds };
                if (value?.bounds) found.push(value.bounds);
              }
              cursor.continue();
              return;
            }
            if (found.length !== 1) {
              reject(new Error(`expected exactly 1 stored map, found ${found.length}`));
              return;
            }
            resolve(found[0]);
          };
          all.onerror = (): void => reject(new Error("cursor failed"));
        };
      }),
  );

test.describe("GeoPDF page cropped out of a taller map frame", () => {
  test("places the overlay on the page's own extent, not the map frame's", async ({ page }) => {
    test.slow();

    const dir = await fs.mkdtemp(path.join(os.tmpdir(), "mapvald-georef-"));
    const file = path.join(dir, `${MAP_NAME}.pdf`);
    await fs.writeFile(file, await buildGeoPdf(MOSBUKTA));

    try {
      const dash = new DashboardPage(page);
      await dash.goto();

      /* Driven directly rather than via dash.uploadMap(), which would dismiss the
       * manual-align dialog for us. Landing in the library WITHOUT ever confirming
       * an alignment is itself the proof that georeferencing was extracted. */
      await page.getByTestId("dashboard-upload-empty").click();
      await page.locator("#UploadMapDialog").waitFor({ state: "visible" });
      await page.locator("#UploadMapFileInput").setInputFiles(file);

      await expect(dash.cardByName(MAP_NAME)).toBeVisible({ timeout: 120000 });
      await expect(page.locator("#ManualAlignDialog")).toBeHidden();

      const bounds = await readStoredBounds(page);

      /* The regression: north must be the page's top edge, ~463 m south of the
       * map frame's north edge that GPTS reports. */
      expect(bounds.north).toBeLessThan(RAW_GPTS_NORTH);
      expect((RAW_GPTS_NORTH - bounds.north) * 111132).toBeCloseTo(462.6, 0);

      expect(bounds.north).toBeCloseTo(EXPECTED.north, 6);
      expect(bounds.south).toBeCloseTo(EXPECTED.south, 6);
      expect(bounds.east).toBeCloseTo(EXPECTED.east, 6);
      expect(bounds.west).toBeCloseTo(EXPECTED.west, 6);
    } finally {
      await fs.rm(dir, { recursive: true, force: true });
    }
  });
});
