import { test, expect, type Page } from "@playwright/test";

/* Accept-Language and navigator.language are separate browser settings and can
 * disagree: privacy tooling normalises the header, and a cached SSR response
 * can carry a locale chosen for someone else. When they disagree the client has
 * to adopt whatever the server already rendered — re-detecting means server and
 * client render different text, React throws the SSR tree away and rebuilds it,
 * and the page flashes the wrong language while dropping any tap that lands in
 * the gap (MAP-20).
 *
 * navigator.language is Norwegian here; the header says English. Phone viewport
 * because the menu button this asserts on is md:hidden. */
test.use({ locale: "nb-NO", viewport: { width: 390, height: 844 } });

const serveEnglishToTheServer = async (page: Page): Promise<void> => {
  await page.route("**/app", async (route) => {
    if (route.request().resourceType() !== "document") return route.continue();
    await route.continue({
      headers: { ...route.request().headers(), "accept-language": "en-US,en;q=0.9" },
    });
  });
};

const isHydrationComplaint = (text: string): boolean =>
  /hydrat|didn't match|did not match/i.test(text);

test("hydrates cleanly when the header and navigator disagree", async ({ page }) => {
  await serveEnglishToTheServer(page);
  const mismatches: string[] = [];
  /* React reports these two different ways: a text mismatch throws (it forces a
     full client rebuild), while an attribute mismatch is only a console.error.
     Watch both — listening to pageerror alone would miss the quieter kind. */
  page.on("pageerror", (e) => {
    if (isHydrationComplaint(e.message)) mismatches.push(`pageerror: ${e.message.split("\n")[0]}`);
  });
  page.on("console", (msg) => {
    if (msg.type() === "error" && isHydrationComplaint(msg.text())) {
      mismatches.push(`console: ${msg.text().split("\n")[0]}`);
    }
  });

  await page.goto("/app", { waitUntil: "domcontentloaded" });
  await page.waitForTimeout(6000);

  expect(mismatches).toEqual([]);
});

test("settles on the language the server rendered, not a second opinion", async ({ page }) => {
  await serveEnglishToTheServer(page);
  await page.goto("/app", { waitUntil: "domcontentloaded" });

  /* The server committed to English, so the UI must stay English rather than
     flipping to Norwegian off navigator.language. */
  /* The English word, deliberately — a testid would pass in either language
     and this test exists to prove the server's choice stuck. "Meny" does not
     contain "Menu", so the Norwegian render fails here. */
  await expect(page.getByRole("button", { name: "Menu" })).toBeVisible();
  await expect(page.locator("html")).toHaveAttribute("lang", "en");
});
