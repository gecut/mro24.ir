import { expect, type Locator, type Page, test } from "@playwright/test";

import { fillSignIn, phone, sample } from "./_storefront";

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

/**
 * Writes one word of sixty letters, which has no place to break, into the text and expects every line of it inside the card
 * around it and on the screen: cut off or pushed out, it would stand outside.
 */
async function expectInside(text: Locator, card: Locator) {
  await text.evaluate((element) => {
    element.textContent = `https://${"a".repeat(52)}`;
  });
  const lines = await text.evaluate((element) => {
    const range = document.createRange();

    range.selectNodeContents(element);

    return [...range.getClientRects()].map(({ left, right }) => ({ left, right }));
  });
  const box = await card.boundingBox();

  if (!box) throw new Error("the card is not shown");

  for (const line of lines) {
    expect.soft(line.left, "the left end of a line").toBeGreaterThanOrEqual(Math.max(0, box.x) - 0.5);
    expect.soft(line.right, "the right end of a line").toBeLessThanOrEqual(Math.min(phone.viewport.width, box.x + box.width) + 0.5);
  }
}

test("a long word in the title of a product breaks inside its card", async ({ page }) => {
  await page.goto(sample.product, { waitUntil: "networkidle" });
  const title = page.getByRole("heading", { level: 1 });

  await expectInside(title, title.locator("xpath=.."));
});

test("a long word in an article breaks inside its card", async ({ page }) => {
  await page.goto(sample.article, { waitUntil: "networkidle" });
  const text = page.locator(".rich-text p").first();

  await expectInside(text, page.locator(".rich-text").first().locator("xpath=.."));
});

test("a long word in an address breaks inside its card", async ({ page }) => {
  await page.goto("/auth?return=%2Fprofile");
  await fillSignIn(page, "09130000010");
  await page.waitForURL("**/profile");

  const overview = page.getByRole("main").locator("button[aria-pressed] p").filter({ visible: true }).first();

  await expectInside(overview, overview.locator("xpath=.."));
  await expectInside(overview.locator("xpath=..").locator("span").first(), overview.locator("xpath=.."));
  await page.goto("/profile?tab=addresses", { waitUntil: "networkidle" });
  const address = page.getByRole("main").locator('[role="button"] p').filter({ visible: true }).first();

  const addressCard = address.locator('xpath=ancestor::*[@role="button"]');

  await expectInside(address, addressCard);
  await expectInside(addressCard.locator("span").first(), addressCard);
});
