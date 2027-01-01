import { expect, type Page, test } from "@playwright/test";

import { phone } from "./_storefront";

/** Short and long pages of the shop, and a product that does not exist. */
const addresses = ["/", "/shop", "/blogs", "/contact", "/terms", "/shop/no-such-product"];
const viewports = [
  { height: 844, width: 390 },
  { height: 932, width: 430 },
  // From `md` the header is one row of another height.
  { height: 900, width: 1280 },
];

const footerTop = (page: Page) => page.locator("footer").evaluate((footer) => footer.getBoundingClientRect().top);

test.use(phone);

for (const viewport of viewports) {
  test(`the footer starts below the first screen at ${viewport.width}×${viewport.height}`, async ({ page }) => {
    await page.setViewportSize(viewport);

    for (const address of addresses) {
      await page.goto(address, { waitUntil: "networkidle" });
      expect(await page.evaluate(() => window.scrollY)).toBe(0);
      expect.soft(await footerTop(page), address).toBeGreaterThanOrEqual(await page.evaluate(() => window.innerHeight));
    }
  });
}

test("the row with the search stays at the top of the screen", async ({ page }) => {
  await page.goto("/shop", { waitUntil: "networkidle" });
  await page.evaluate(() => window.scrollTo(0, 600));
  const row = page.locator("[data-site-bar]:not([data-site-header])");

  await expect.poll(() => row.evaluate((element) => element.getBoundingClientRect().top)).toBe(0);
});

test("the empty cart, which has no footer, does not scroll where it fits the screen", async ({ page }) => {
  // On a phone what the empty cart shows is longer than the screen by itself.
  await page.setViewportSize({ height: 900, width: 1280 });
  await page.goto("/cart", { waitUntil: "networkidle" });
  await expect(page.locator("footer")).toHaveCount(0);
  expect(await page.evaluate(() => document.documentElement.scrollHeight - window.innerHeight)).toBeLessThanOrEqual(0);
});
