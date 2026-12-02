import { test, expect, type Page } from "@playwright/test";

/* Layout assertions that only a real browser can make.
 *
 * The bug these exist for: the wordmark was an `inline-flex` box, so it aligned
 * on its wrapper's text baseline and the wrapper's line-height reserved
 * descender space *below* it. A 28px lockup sat inside a 34px anchor, and the
 * header's `items-center` then centred the anchor — leaving the logo 3.5px
 * above the middle, with 10.5px of gap above and 17.5px below.
 *
 * jsdom does no layout, so a component test cannot see any of this. */

test.use({ locale: "en-US" });

/* Half a device pixel of rounding is unavoidable when a 28px child is centred
 * in a 56px bar; anything beyond that is a real misalignment. */
const TOLERANCE = 1.5;

const centreOffset = async (page: Page, container: string, child: string): Promise<number> =>
  page.evaluate(
    ([containerSelector, childSelector]) => {
      const outer = document.querySelector(containerSelector)?.getBoundingClientRect();
      const inner = document.querySelector(childSelector)?.getBoundingClientRect();
      if (!outer || !inner) return Number.NaN;
      return (outer.top + outer.bottom) / 2 - (inner.top + inner.bottom) / 2;
    },
    [container, child] as const,
  );

for (const { name, width, height } of [
  { name: "phone", width: 390, height: 844 },
  { name: "desktop", width: 1280, height: 900 },
]) {
  test.describe(`app header on ${name}`, () => {
    test.use({ viewport: { width, height } });

    test("centres the wordmark vertically in the bar", async ({ page }) => {
      await page.goto("/app");
      await expect(page.locator("#AppHeader img")).toBeVisible();

      const offset = await centreOffset(page, "#AppHeader", "#AppHeader img");
      expect(Math.abs(offset)).toBeLessThan(TOLERANCE);
    });

    test("leaves the same gap above the logo as below it", async ({ page }) => {
      /* Stated the way the eye reads it: the asymmetry is what was visible, not
         the offset from a computed midpoint. */
      await page.goto("/app");
      await expect(page.locator("#AppHeader img")).toBeVisible();

      const { above, below } = await page.evaluate(() => {
        const header = document.querySelector("#AppHeader")!.getBoundingClientRect();
        const logo = document.querySelector("#AppHeader img")!.getBoundingClientRect();
        return { above: logo.top - header.top, below: header.bottom - logo.bottom };
      });
      expect(Math.abs(above - below)).toBeLessThan(TOLERANCE * 2);
    });

    test("wraps the wordmark in a link no taller than the lockup itself", async ({ page }) => {
      /* The direct cause: any extra height in the anchor is baseline leading,
         and it is that slack the centring was dividing up. */
      await page.goto("/app");
      await expect(page.locator("#AppHeader img")).toBeVisible();

      const { link, mark } = await page.evaluate(() => {
        const anchor = document.querySelector("#AppHeader a")!.getBoundingClientRect();
        const logo = document.querySelector("#AppHeader img")!.getBoundingClientRect();
        return { link: anchor.height, mark: logo.height };
      });
      expect(link).toBeLessThanOrEqual(mark + 0.5);
    });

    test("aligns the wordmark with the menu button", async ({ page }) => {
      /* Both sides of the bar have to agree, which is what actually reads as
         crooked when they do not. */
      await page.goto("/app");
      await expect(page.locator("#AppHeader img")).toBeVisible();

      const { logoMid, buttonMid } = await page.evaluate(() => {
        const logo = document.querySelector("#AppHeader img")!.getBoundingClientRect();
        const button = document
          .querySelector('#AppHeader [data-testid="open-menu"]')!
          .getBoundingClientRect();
        return {
          logoMid: (logo.top + logo.bottom) / 2,
          buttonMid: (button.top + button.bottom) / 2,
        };
      });
      expect(Math.abs(logoMid - buttonMid)).toBeLessThan(TOLERANCE);
    });
  });
}

test.describe("site footer lockup", () => {
  test.use({ viewport: { width: 1280, height: 900 } });

  test("stays horizontally centred rather than stretching across its column", async ({ page }) => {
    /* The reason the fix is `flex w-fit` and not plain `flex`: block-level
       alone would fill the column and left-align the lockup inside it. */
    await page.goto("/");
    const footerMark = page.locator("footer a span").first();
    await expect(footerMark).toBeVisible();

    const { markCentre, columnCentre, markWidth, columnWidth } = await page.evaluate(() => {
      const mark = document.querySelector("footer a span")!;
      const column = mark.closest(".flex.flex-col")!;
      const m = mark.getBoundingClientRect();
      const c = column.getBoundingClientRect();
      return {
        markCentre: (m.left + m.right) / 2,
        columnCentre: (c.left + c.right) / 2,
        markWidth: m.width,
        columnWidth: c.width,
      };
    });

    expect(Math.abs(markCentre - columnCentre)).toBeLessThan(2);
    expect(markWidth).toBeLessThan(columnWidth);
  });
});
