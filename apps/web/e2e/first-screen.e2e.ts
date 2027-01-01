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

// Safari colours its bar solid when a fixed or sticky element with a background reaches the last pixels of the screen
// and is about as wide as it; without one the page shows through.
test("nothing fixed covers the bottom edge of the screen, so the page shows below the bar of Safari", async ({ page }) => {
  for (const address of [...addresses, "/cart"]) {
    await page.goto(address, { waitUntil: "networkidle" });
    const bar = page.locator('nav[aria-label="ناوبری پایین موبایل"]');

    await expect(bar).toBeVisible();
    expect.soft(await bar.evaluate((nav) => window.innerHeight - nav.getBoundingClientRect().bottom), address).toBe(16);
    expect.soft(await page.evaluate(() => [...document.querySelectorAll("body *")]
      .filter((element) => {
        const { backgroundColor, backgroundImage, position } = getComputedStyle(element);
        const { bottom, height, top, width } = element.getBoundingClientRect();
        const transparent = backgroundImage === "none" && (backgroundColor === "transparent" || /^rgba\(.*, 0\)$|\/ 0\)$/u.test(backgroundColor));

        return (position === "fixed" || position === "sticky") && !transparent && height > 0
          && width >= window.innerWidth * 0.8 && top < window.innerHeight && bottom >= window.innerHeight - 4;
      })
      .map((element) => element.outerHTML.slice(0, 160))), address).toEqual([]);
  }
});
