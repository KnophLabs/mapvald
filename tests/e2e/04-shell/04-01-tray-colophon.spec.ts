import { test, expect, type Page } from "@playwright/test";
import * as fs from "node:fs";
import * as path from "node:path";

/* The installed app redirects "/" straight to the map, so the phone menu tray
 * is the only place the version, the creator credit, and the legal pages are
 * reachable (MAP-20).
 *
 * These cover what the component tests structurally can't: they mock the router,
 * so they assert the href strings we typed rather than that the routes resolve —
 * and jsdom loads no stylesheet, so `md:hidden` and the tray's scroll behaviour
 * are invisible to them. */

const { version: APP_VERSION } = JSON.parse(
  fs.readFileSync(path.resolve(process.cwd(), "package.json"), "utf-8"),
) as { version: string };

/* Pin the locale. Playwright defaults it to the host's, and with no cookie set
 * the app renders whatever the browser asks for — so on a Norwegian machine
 * (i.e. most of this team's) the link and heading selectors below would look for
 * English and find Norwegian. Locale-independence is 04-02's job, not this
 * file's. */
test.use({ locale: "en-US" });

const PHONE = { width: 390, height: 844 };
/* iPhone SE landscape. Deliberately not a 14/15 (844x390): those are wider than
 * the 768px `md` breakpoint in landscape and get the desktop nav, not the tray. */
const PHONE_LANDSCAPE = { width: 667, height: 375 };

const trayNav = (page: Page) => page.getByRole("navigation", { name: "About and terms" });

const openTray = async (page: Page): Promise<void> => {
  /* The map page hydrates late (maplibre), and the trigger is server-rendered
     before React attaches Radix's handler — so a single click can land on a
     dead button. Retry until the tray actually opens. */
  await expect(async () => {
    await page.getByTestId("open-menu").click();
    await expect(trayNav(page)).toBeVisible({ timeout: 1000 });
  }).toPass({ timeout: 20_000 });
};

test.describe("menu tray colophon", () => {
  test.use({ viewport: PHONE });

  test("carries the running version", async ({ page }) => {
    await page.goto("/app");
    await openTray(page);
    /* The real built value, so a broken __APP_VERSION__ define fails here even
       though the component test's vitest `define` would mask it. */
    await expect(page.getByTestId("app-version")).toHaveText(`v${APP_VERSION}`);
  });

  test("credits Knoph Labs with a working off-site link", async ({ page }) => {
    await page.goto("/app");
    await openTray(page);
    await expect(page.getByRole("link", { name: "Knoph Labs AS" })).toHaveAttribute(
      "href",
      "https://knophlabs.no",
    );
    await expect(page.getByText(/Org\. 937 285 124/)).toBeVisible();
  });

  /* These pages have to stay reachable from the installed app, which never
     shows the landing footer. Each asserts the destination's
     own <title>, so a route that stopped resolving fails here instead of
     silently landing on a blank shell. */
  for (const { link, url, title } of [
    { link: "How it works", url: "/how-it-works", title: /How Mapvald works/i },
    { link: "Terms of Service", url: "/terms", title: /Terms of Service/i },
    { link: "Privacy", url: "/privacy", title: /Privacy/i },
  ]) {
    test(`"${link}" resolves to a real page`, async ({ page }) => {
      await page.goto("/app");
      await openTray(page);
      await trayNav(page).getByText(link, { exact: true }).click();
      await expect(page).toHaveURL(new RegExp(`${url}$`));
      await expect(page).toHaveTitle(title);
      /* Following a link dismisses the tray — otherwise it would cover the page
         the user just asked for. */
      await expect(trayNav(page)).toBeHidden();
    });
  }

  test("colophon stays reachable when the tray overflows in landscape", async ({ page }) => {
    await page.setViewportSize(PHONE_LANDSCAPE);
    await page.goto("/app");
    await openTray(page);

    const stamp = page.getByTestId("app-version");
    await stamp.scrollIntoViewIfNeeded();
    await expect(stamp).toBeInViewport();
    /* The sheet scrolls its contents rather than itself, so the close control
       stays put instead of scrolling away with the colophon. */
    await expect(page.getByRole("button", { name: "Close" })).toBeInViewport();
  });
});

test.describe("desktop shell", () => {
  test.use({ viewport: { width: 1280, height: 900 } });

  /* Inverted in MAP-23. The tray used to be phone-only, with an inline nav from
     `md` up — two navigation models to keep in step, and the map page had no
     room for the wide one. The tray is now the only navigation at every width,
     so the imprint and the preferences have one home instead of two. */
  test("uses the same tray as the phone, not an inline nav", async ({ page }) => {
    await page.goto("/app");
    await expect(page.getByTestId("open-menu")).toBeVisible();
    /* No bare nav links in the bar — those moved inside the tray. */
    await expect(page.getByRole("link", { name: "Open map" })).toBeHidden();

    /* Same retry as the phone cases: the map page hydrates late and the trigger
       is server-rendered before Radix attaches, so a single click can land on a
       dead button. */
    await openTray(page);
    await expect(page.getByTestId("app-version")).toHaveText(`v${APP_VERSION}`);
  });

  test("landing footer shows the same version the tray does", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByTestId("app-version")).toHaveText(`v${APP_VERSION}`);
  });
});
