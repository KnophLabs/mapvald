import { test, expect, type Page } from "@playwright/test";

import { CONSENT_KEY } from "../../../src/lib/consent";

/* Cookie-consent gating (MAP-21). The compliance-critical guarantee is that
 * Google Analytics loads ONLY after the visitor taps Accept — never before, and
 * never after Reject. Component tests mock the analytics module, so they can't
 * prove the real <script> injection; these do it against the built app.
 *
 * The web server runs with a dummy VITE_GA_MEASUREMENT_ID (see playwright.config)
 * so the banner is present. Locale is pinned — the banner copy is asserted by
 * role, but the "Cookie settings" reopen text is English. */
test.use({
  locale: "en-US",
  /* Opt out of the suite-wide "already decided" seed in playwright.config.ts —
   * these are the tests that need an undecided visitor. Every Playwright test
   * gets a fresh context, so an empty state is genuinely undecided with nothing
   * leaking between runs.
   *
   * Deliberately NOT an addInitScript that clears the key: that re-runs on every
   * navigation, so it also wiped the decision during the page.reload() below and
   * made "a reload must not re-prompt" impossible to satisfy. */
  storageState: { cookies: [], origins: [] },
});

const banner = (page: Page) => page.getByTestId("cookie-consent");
const gaScript = (page: Page) => page.locator("script[src*='googletagmanager']");

test("shows the banner to an undecided visitor and loads no analytics yet", async ({ page }) => {
  await page.goto("/");
  await expect(banner(page)).toBeVisible();
  /* The whole point: nothing analytics-related is on the page pre-consent. */
  await expect(gaScript(page)).toHaveCount(0);
});

test("Accept loads gtag.js and remembers the choice", async ({ page }) => {
  await page.goto("/");
  await banner(page).getByRole("button", { name: "Accept" }).click();

  await expect(banner(page)).toBeHidden();
  await expect(gaScript(page)).toHaveCount(1);

  /* The <script> tag alone proves nothing about measurement. gtag.js only acts on
   * dataLayer entries that are real `arguments` objects; when we pushed a
   * rest-parameter Array the tag loaded and zero hits were ever sent — silently,
   * in production. Assert the entry TYPE, which is deterministic and needs no
   * network, rather than the tag's presence. */
  const entryKinds = await page.evaluate(() =>
    (window.dataLayer ?? []).map((entry) => Object.prototype.toString.call(entry)),
  );
  expect(entryKinds).toContain("[object Arguments]");
  expect(entryKinds).not.toContain("[object Array]");

  const stored = await page.evaluate((key) => window.localStorage.getItem(key), CONSENT_KEY);
  expect(stored).toBe("granted");

  /* A reload must not re-prompt, and analytics loads straight away. Assert the
   * script FIRST: it is the positive signal that the reloaded page has hydrated
   * and re-read the stored consent. Checking the banner first would pass while
   * the page is still blank, proving nothing. */
  await page.reload();
  await expect(gaScript(page)).toHaveCount(1);
  await expect(banner(page)).toBeHidden();
});

test("Reject stores the choice and never injects analytics", async ({ page }) => {
  await page.goto("/");
  await banner(page).getByRole("button", { name: "Reject" }).click();

  await expect(banner(page)).toBeHidden();
  await expect(gaScript(page)).toHaveCount(0);

  const stored = await page.evaluate((key) => window.localStorage.getItem(key), CONSENT_KEY);
  expect(stored).toBe("denied");
});

test("Cookie settings in the footer re-opens the banner", async ({ page }) => {
  await page.goto("/");
  await banner(page).getByRole("button", { name: "Reject" }).click();
  await expect(banner(page)).toBeHidden();

  await page.getByRole("button", { name: "Cookie settings" }).click();
  await expect(banner(page)).toBeVisible();
  /* Changing the mind to Accept now does load analytics. */
  await banner(page).getByRole("button", { name: "Accept" }).click();
  await expect(gaScript(page)).toHaveCount(1);
});

/* The tray path is a separate surface from the footer one above, and it was
 * genuinely broken: the Sheet overlay is z-[2000] and the banner z-[1300], so
 * reopening consent from inside an open tray hid the banner behind the overlay
 * entirely — invisible and unclickable. The footer test could never catch it. */
test.describe("Cookie settings in the menu tray", () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test("closes the tray and shows the banner where it can be used", async ({ page }) => {
    /* The tray lives in AppShell, which the landing page does not use. */
    await page.goto("/app");
    await banner(page).getByRole("button", { name: "Reject" }).click();
    await expect(banner(page)).toBeHidden();

    /* The trigger is server-rendered before Radix attaches; retry until it opens. */
    await expect(async () => {
      await page.getByTestId("open-menu").click();
      await expect(page.getByRole("button", { name: "Cookie settings" })).toBeVisible({
        timeout: 1000,
      });
    }).toPass({ timeout: 20_000 });

    await page.getByRole("button", { name: "Cookie settings" }).click();

    /* Visible is not enough — behind the overlay it would still report visible.
     * Clicking Accept is the assertion that it is genuinely reachable. */
    await expect(banner(page)).toBeVisible();
    await banner(page).getByRole("button", { name: "Accept" }).click();
    await expect(gaScript(page)).toHaveCount(1);
  });
});
