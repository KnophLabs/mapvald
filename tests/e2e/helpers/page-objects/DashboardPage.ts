import { type Page, type Locator, expect } from "@playwright/test";

/* Page object for /dashboard (the map library) + the upload flow. Specs talk to
 * this instead of poking test-ids directly, so selector changes live here. */
export class DashboardPage {
  constructor(private readonly page: Page) {}

  async goto(): Promise<void> {
    await this.page.goto("/dashboard");
    /* The library is a client-only shell — wait for it to hydrate. */
    await this.page.getByTestId("dashboard-upload").waitFor({ state: "visible", timeout: 30000 });
  }

  mapCards(): Locator {
    return this.page.getByTestId("map-card");
  }

  cardByName(name: string): Locator {
    return this.mapCards().filter({ hasText: name });
  }

  private async openUploadDialog(): Promise<void> {
    const empty = this.page.getByTestId("dashboard-upload-empty");
    if (await empty.isVisible().catch(() => false)) {
      await empty.click();
    } else {
      await this.page.getByTestId("dashboard-upload").click();
    }
    await this.page.locator("#UploadMapDialog").waitFor({ state: "visible" });
  }

  uploadDialog(): Locator {
    return this.page.locator("#UploadMapDialog");
  }

  uploadError(): Locator {
    return this.page.getByTestId("upload-error");
  }

  /* Opens the upload dialog and selects a file, without waiting for success —
   * used to exercise the error path (e.g. a file that fails to parse). */
  async chooseUploadFile(filePath: string): Promise<void> {
    await this.openUploadDialog();
    await this.page.locator("#UploadMapFileInput").setInputFiles(filePath);
  }

  /* Uploads a (Geo)PDF and waits for it to land in the library. Tolerates both
   * paths: a georeferenced PDF saves directly; a non-georeferenced one opens the
   * manual-align dialog, which we confirm. Parsing a large PDF (pdfjs render) is
   * slow, hence the generous budget. */
  async uploadMap(filePath: string): Promise<void> {
    const before = await this.mapCards().count();
    await this.openUploadDialog();
    await this.page.locator("#UploadMapFileInput").setInputFiles(filePath);

    const align = this.page.locator("#ManualAlignDialog");
    await expect(async () => {
      if (await align.isVisible().catch(() => false)) {
        await this.page.getByTestId("align-save").click();
      }
      await expect(this.mapCards()).toHaveCount(before + 1, { timeout: 2000 });
    }).toPass({ timeout: 120000 });
  }

  async rename(currentName: string, newName: string): Promise<void> {
    await this.cardByName(currentName).getByTestId("map-rename").click();
    await this.page.getByTestId("rename-input").fill(newName);
    await this.page.getByTestId("rename-save").click();
  }

  async deleteMap(name: string): Promise<void> {
    await this.cardByName(name).getByTestId("map-delete").click();
    await this.page.getByTestId("confirm-accept").click();
  }

  uploadButton(): Locator {
    return this.page.getByTestId("dashboard-upload");
  }
}
