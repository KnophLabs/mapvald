import { test, expect } from "@playwright/test";
import { writeFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { DashboardPage } from "../helpers/page-objects/DashboardPage";
import { CORRUPT_PDF_FIXTURE } from "../config";

/* A file that can't be processed should fail with a meaningful, in-dialog
 * message — never a generic crash/error page. (The size-ceiling path is covered
 * exhaustively by unit tests; this proves the graceful-catch surface.) */
test.describe("Upload error handling", () => {
  test("a malformed PDF shows a clear error and keeps the app alive", async ({ page }) => {
    test.slow();
    const dash = new DashboardPage(page);
    await dash.goto();

    await dash.chooseUploadFile(CORRUPT_PDF_FIXTURE.path);

    /* A meaningful error appears inside the dialog… */
    await expect(dash.uploadError()).toBeVisible({ timeout: 30000 });
    /* …the dialog stays open (recoverable — user can pick another file)… */
    await expect(dash.uploadDialog()).toBeVisible();
    /* …and the app did NOT fall back to the generic error page. */
    await expect(page.getByText("This page didn't load")).toHaveCount(0);
  });

  test("a file over the hard ceiling is rejected before parsing", async ({ page }) => {
    test.slow();
    /* The dev server runs with VITE_MAX_UPLOAD_MB=25 (see playwright.config.ts).
     * Build a ~28 MB .pdf so it's over the ceiling; the size guard rejects it
     * before any parsing, so the bytes are never read. */
    const oversizedPath = join(tmpdir(), "mapvald-oversized.pdf");
    const buf = Buffer.alloc(28 * 1024 * 1024, 0);
    buf.write("%PDF-1.4\n", 0, "ascii");
    writeFileSync(oversizedPath, buf);

    try {
      const dash = new DashboardPage(page);
      await dash.goto();

      await dash.chooseUploadFile(oversizedPath);

      /* Rejected with the "too large" message, dialog stays open, app alive. */
      await expect(dash.uploadError()).toBeVisible({ timeout: 30000 });
      await expect(dash.uploadDialog()).toBeVisible();
      await expect(page.getByText("This page didn't load")).toHaveCount(0);
    } finally {
      rmSync(oversizedPath, { force: true });
    }
  });
});
