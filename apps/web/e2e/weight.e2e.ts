import { expect, test } from "@playwright/test";

import { callsOf, phone, resetCalls, sample, watchLoad } from "./_storefront";

/**
 * What a first visit may load, in kilobytes as the edge sends them (Brotli 4). The numbers stand a little above what was
 * measured, so a new dependency on every page breaks them and a normal change does not. Raise one only with the reason.
 */
const budgets = {
  // The home page of the demo moves its slides and its reviews, and holds a form with stars.
  "/": { css: 46, script: 381 },
  "/auth": { css: 46, script: 365 },
  // The wishlist hearts bring `useQuery` and `MutationObserver` to `/` and here: 2 KB.
  "/blogs": { css: 46, script: 351 },
  "/cart": { css: 46, script: 380 },
  "/shop": { css: 46, script: 410 },
  // The product cards below an article buy without leaving it, which is 5 KB more than the magazine.
  // The query client is 9 KB on every page of the shop.
  // The signed-in person in it, with its keys (`useQuery`, `@orpc/tanstack-query`), is 4 KB more.
  [sample.article]: { css: 46, script: 349 },
  [sample.category]: { css: 46, script: 410 },
  [sample.product]: { css: 46, script: 410 },
};

test.use(phone);

for (const [address, budget] of Object.entries(budgets)) {
  test(`${address} stays in its budget, does not jump and asks no service for a new visitor`, async ({ page }) => {
    const load = await watchLoad(page);

    await resetCalls();
    await page.goto(address, { waitUntil: "load" });
    const script = load.kilobytes("Script");
    const css = load.kilobytes("Stylesheet");

    await page.waitForLoadState("networkidle");
    test.info().annotations.push({ description: `script ${Math.round(script)} KB, css ${Math.round(css)} KB`, type: "weight" });
    expect.soft(script, "scripts until the load").toBeLessThan(budget.script);
    expect.soft(css, "style sheets").toBeLessThan(budget.css);
    expect.soft(await load.shift(), "layout shift").toBeLessThan(0.02);
    expect.soft(await callsOf("browserToApi"), "a visitor without cookies has no cart and no account").toEqual([]);
  });
}

test("no style of a component that the shop does not use comes back", async ({ page }) => {
  await page.goto("/shop");
  const css = await page.evaluate(async () => {
    const sheets = [...document.querySelectorAll<HTMLLinkElement>('link[rel="stylesheet"]')].map(({ href }) => href);

    return (await Promise.all(sheets.map(async (href) => (await fetch(href)).text()))).join("\n");
  });

  // These two rules of the HeroUI calendar made each inserted element restyle the whole page: 250 ms of every first press.
  expect(css).not.toMatch(/td:has\(\s*\+/u);
  expect(css).not.toContain("range-calendar");
});
