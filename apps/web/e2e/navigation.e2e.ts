import { readFileSync } from "node:fs";
import path from "node:path";

import { instant } from "@next/playwright";
import { expect, type Locator, type Page, test } from "@playwright/test";

import { rigRoot } from "../scripts/rig/config.mjs";
import { warmedUp } from "../scripts/rig/stack.mjs";
import { askWeb, fillSignIn, hydrated, phone, sample } from "./_storefront";

const header = (page: Page) => page.locator("[data-site-header]:visible");

/** Opens the page and lets its links load what they load ahead. A quiet network does not mean that React took over yet. */
async function arrive(page: Page, address: string) {
  await page.goto(address);
  await page.waitForLoadState("networkidle");
  await page.waitForFunction(() => {
    const control = [...document.querySelectorAll("main a, main button")].find((element) => element.getClientRects().length > 0);

    return control !== undefined && Object.keys(control).some((key) => key.startsWith("__reactProps"));
  });
}

/** Presses the card of a product, which opens the quick view, and gives the link there to its whole page. */
async function openQuickView(page: Page, product: string) {
  await page.locator(`main a[href="${product}"]`).filter({ visible: true }).first().click();
  const link = page.getByRole("dialog").locator(`a[href="${product}"]`);

  await expect(link).toBeVisible();

  return link;
}

test.beforeAll(() => warmedUp());

test.describe("a click shows the frame of the next page at once", () => {
  test.use(phone);

  const journeys = [
    { from: "/", frame: '[aria-label="در حال بارگذاری محصولات"], main h1', link: 'footer a[href="/shop"]', to: "/shop" },
    { from: "/shop/c/bags", frame: "[aria-busy=true], main h1", link: null, to: sample.product },
    { from: "/blogs", frame: "[aria-busy=true], main h1", link: `main a[href="${sample.article}"]`, to: sample.article },
    { from: "/", frame: "[aria-busy=true], main h1, main h2", link: 'footer a[href="/cart"]', to: "/cart" },
  ];

  for (const { from, frame, link, to } of journeys) {
    test(`${from} to ${to}`, async ({ page }) => {
      await arrive(page, from);
      const target = link === null ? await openQuickView(page, to) : page.locator(link).filter({ visible: true }).first();

      await target.scrollIntoViewIfNeeded();
      // The first touch loads what a link at rest does not.
      await target.hover();
      await page.waitForLoadState("networkidle");
      await instant(page, async () => {
        await target.click();
        await page.waitForURL(`**${to}`);
        await expect(header(page)).toBeVisible();
        await expect(page.locator(frame).filter({ visible: true }).first()).toBeAttached();
      });
      await expect(page.locator("main h1, main h2").filter({ visible: true }).first()).toBeVisible();
    });
  }
});

test.describe("the page takes the place of its skeleton without a jump", () => {
  // The first block under the title or the path, in the skeleton and in the page alike.
  const blockTop = (page: Page) =>
    page.locator("main [data-page-frame]").filter({ visible: true }).first().evaluate((element) => Math.round(element.getBoundingClientRect().top + scrollY));

  for (const [name, size] of [["phone", phone], ["desktop", { viewport: { height: 900, width: 1280 } }]] as const) {
    test.describe(name, () => {
      test.use(size);

      for (const [from, to] of [["/shop/c/bags", sample.product], ["/blogs", sample.article], ["/", "/cart"]] as const) {
        test(to, async ({ page }) => {
          if (to === "/cart") {
            await arrive(page, sample.product);
            const saved = page.waitForResponse((response) => response.request().method() === "PUT" && response.url().includes("/rpc/cart/items/"));

            await page.getByRole("button", { name: /افزودن به سبد/u }).filter({ visible: true }).first().click();
            // The line stands in the cart: the button turned into the counter.
            await expect(page.locator("main").getByRole("button", { name: "افزایش تعداد" }).filter({ visible: true }).first()).toBeVisible();
            await saved;
          }
          await arrive(page, from);
          const link = to === sample.product
            ? await openQuickView(page, to)
            : page.locator(`main a[href="${to}"], footer a[href="${to}"]`).filter({ visible: true }).first();
          const skeleton = page.locator("main [aria-busy=true] [data-page-frame]").filter({ visible: true });
          let expected = 0;

          await instant(page, async () => {
            // A click without a touch before it, which would bring the page itself.
            await link.evaluate((element: HTMLElement) => element.click());
            await page.waitForURL(`**${to}`);
            await expect(skeleton).toBeVisible();
            expected = await blockTop(page);
          });
          await expect(skeleton).toHaveCount(0);
          expect(await blockTop(page)).toBe(expected);
        });
      }
    });
  }
});

test.describe("a route draws its own skeleton, and the page keeps its frame", () => {
  const routes = [
    { address: "/" },
    { address: "/shop" },
    { address: sample.product },
    // An empty cart has no lines to keep the place of.
    { address: "/cart", member: "09130000117" },
    { address: "/payment/result" },
    { address: "/checkout", member: "09130000117" },
    { address: "/blogs" },
    { address: sample.article },
    { address: "/terms" },
    { address: "/privacy" },
    { address: "/profile", member: "09130000117" },
  ] as const;
  const frame = "main [data-page-frame]";
  const skeletonFrame = "main [aria-busy=true] [data-page-frame]";
  const frameTop = (page: Page, selector: string) =>
    page.locator(selector).filter({ visible: true }).first().evaluate((element) => Math.round(element.getBoundingClientRect().top + scrollY));

  /**
   * Opens the stored HTML as it stands before the page has arrived: no app script runs, and the boundary with the skeleton
   * loses the id by which the inline script of React would put the page into it.
   */
  async function openWithoutThePage(page: Page, address: string) {
    await page.route(/\/_next\/static\/.*\.js/u, (route) => route.abort());
    await page.addInitScript(() => {
      new MutationObserver(() => {
        for (const boundary of document.querySelectorAll('template[id^="B:"]')) {
          if (boundary.nextElementSibling?.matches("[aria-busy=true]")) boundary.removeAttribute("id");
        }
      }).observe(document, { childList: true, subtree: true });
    });
    await page.goto(address);
  }

  /** The opacity of a waiting skeleton at a moment of its wait, whatever the clock says now. */
  const opacityAt = (skeleton: Locator, ms: number) =>
    skeleton.evaluate((element, time) => {
      const waiting = element.closest(".skeleton-delay") as Element;
      const [wait] = waiting.getAnimations();

      wait?.pause();
      if (wait) wait.currentTime = time;

      return getComputedStyle(waiting).opacity;
    }, ms);

  /** A member with one line in the cart, which `leave` takes out again. */
  async function buyer(page: Page, mobile: string) {
    await page.goto("/auth?return=%2Fshop%2Fcanvas-tote-bag");
    await fillSignIn(page, mobile);
    await page.waitForURL(`**${sample.product}`);
    await arrive(page, sample.product);
    const saved = page.waitForResponse((response) => response.request().method() === "PUT" && response.url().includes("/rpc/cart/items/"));

    const add = page.locator("main").getByRole("button", { name: /افزودن به سبد/u }).filter({ visible: true }).first();
    const counter = page.locator("main").getByRole("button", { name: "افزایش تعداد" }).filter({ visible: true }).first();

    // A line of an earlier run shows the counter; the related products have add buttons of their own.
    if (!(await counter.isVisible())) {
      await add.click();
      await saved;
    } else saved.catch(() => {});

    return async function leave() {
      await arrive(page, "/cart");
      const removed = page.waitForResponse((response) => response.request().method() === "DELETE" && response.url().includes("/rpc/cart/items/"));

      await page.locator("main").getByRole("button", { name: /حذف/u }).filter({ visible: true }).first().click();
      await removed;
    };
  }

  for (const [name, size] of [["phone", phone], ["desktop", { viewport: { height: 900, width: 1280 } }]] as const) {
    test.describe(name, () => {
      test.use(size);

      for (const route of routes) {
        test(route.address, async ({ page }) => {
          const leave = "member" in route ? await buyer(page, route.member) : null;
          const stored = await page.context().newPage();

          await openWithoutThePage(stored, route.address);
          const skeleton = stored.locator(skeletonFrame).filter({ visible: true }).first();

          try {
            await expect(skeleton).toBeVisible();
            await expect.poll(() => skeleton.evaluate((element) => getComputedStyle(element.closest(".skeleton-delay") as Element).opacity)).toBe("1");
            const expected = await frameTop(stored, skeletonFrame);

            await stored.close();
            await arrive(page, route.address);
            await expect(page.locator(skeletonFrame).filter({ visible: true })).toHaveCount(0);
            expect(Math.abs(await frameTop(page, frame) - expected)).toBeLessThanOrEqual(1);
          } finally {
            await leave?.();
          }
        });
      }
    });
  }

  test("keeps the skeleton of the cart in sight while the page takes it over", async ({ page }) => {
    await page.setViewportSize(phone.viewport);
    const leave = await buyer(page, "09130000117");

    // Without the app the page stays as the server drew it: the fallback is gone, and the cart itself shows its lines coming.
    await page.route(/\/_next\/static\/.*\.js/u, (route) => route.abort());
    await page.goto("/cart");
    const skeleton = page.locator("main [aria-busy=true]").filter({ has: page.locator("[data-page-frame]"), visible: true });

    try {
      await expect(skeleton).toBeVisible();
      // A second wait of 150 ms would blink: the visitor saw the fallback before it.
      await expect.poll(() => skeleton.evaluate((element) => getComputedStyle(element).opacity)).toBe("1");
      expect(await skeleton.evaluate((element) => getComputedStyle(element).animationName)).toBe("none");
    } finally {
      await page.unroute(/\/_next\/static\/.*\.js/u);
      await leave();
    }
  });

  for (const reducedMotion of ["no-preference", "reduce"] as const) {
    test(`waits 150 ms unseen and then shows, motion ${reducedMotion}`, async ({ page }) => {
      await page.emulateMedia({ reducedMotion });
      await openWithoutThePage(page, sample.product);
      const skeleton = page.locator(skeletonFrame).filter({ visible: true }).first();

      await expect(skeleton).toBeVisible();
      expect([await opacityAt(skeleton, 0), await opacityAt(skeleton, 149), await opacityAt(skeleton, 151)]).toEqual(["0", "0", "1"]);
    });
  }

  test("shows its skeleton without a script", async ({ browser }) => {
    const still = await browser.newContext({ ...phone, ignoreHTTPSErrors: true, javaScriptEnabled: false });
    const page = await still.newPage();

    // A page this small stands in the stored HTML without a script.
    await page.goto("/payment/result");
    const waiting = page.locator("main .skeleton-delay").filter({ visible: true }).first();

    await expect.poll(() => waiting.evaluate((element) => getComputedStyle(element).opacity)).toBe("1");
    await still.close();
  });

  // The HTML of the build is what a first visit streams from: the fallback of the route, and later the one of the page.
  // Two alike begin the wait anew, and the screen goes blank between them. Of an article and a product the build leaves
  // an empty file, so their stored pages are asked of the shop.
  test("the build holds no skeleton twice", async ({ request }) => {
    const fallbacksOf = (html: string) =>
      [...html.matchAll(/<template id="B:[0-9a-f]+"><\/template><div aria-busy="true"[^>]*? class="([^"]*)"/gu)].map(([, look]) => look);
    const holdsTwice = (looks: readonly unknown[]) => looks.length !== new Set(looks).size;
    const shells = ["index", "shop", "cart", "checkout", "payment/result", "blogs", "privacy", "terms", "contact", "profile"];
    const twice = shells.filter((shell) => {
      const html = readFileSync(path.join(rigRoot, `builds/testing/apps/web/.next/server/app/${shell}.html`), "utf8");

      expect(html, shell).not.toBe("");

      return holdsTwice(fallbacksOf(html));
    });

    for (const address of [sample.article, sample.product]) {
      const looks = fallbacksOf((await askWeb(request, address)).html);

      expect(looks, address).not.toEqual([]);
      if (holdsTwice(looks)) twice.push(address);
    }

    expect(twice).toEqual([]);
  });

  test.describe("on a slow line", () => {
    test.use(phone);

    type Frame = "content" | "shown" | "unseen";
    type Watched = { __frames: Frame[]; __waits: number };

    /**
     * Notes for every frame what stands of the skeletons of a page: nothing, one still in its wait, or one to be seen.
     * `__waits` counts the moments at which a new wait began.
     */
    const watch = (page: Page) =>
      page.addInitScript(() => {
        const watched = window as unknown as Watched;
        const known = new WeakSet();

        Object.assign(watched, { __frames: [], __waits: 0 });
        const look = () => {
          const skeletons = [...document.querySelectorAll("main .skeleton-delay, main [role=status][aria-busy=true]")]
            .filter((element) => element.getClientRects().length > 0);
          const waiting = skeletons.filter((element) => element.classList.contains("skeleton-delay"));
          const isUnseen = (element: Element) => Number(getComputedStyle(element.closest(".skeleton-delay") ?? element).opacity) < 1;

          if (waiting.some((element) => !known.has(element))) watched.__waits += 1;
          for (const element of waiting) known.add(element);
          const now: Frame = skeletons.length === 0 ? "content" : skeletons.every(isUnseen) ? "unseen" : "shown";

          if (watched.__frames.at(-1) !== now) watched.__frames.push(now);
          requestAnimationFrame(look);
        };

        requestAnimationFrame(look);
      });
    const forget = (page: Page) => page.evaluate(() => Object.assign(window, { __frames: [], __waits: 0 }));

    /** One wait at most, and from it one way to the content: seen never turns unseen, and no skeleton comes back. */
    async function expectOneSkeleton(page: Page) {
      await expect(page.locator("main [role=status][aria-busy=true]").filter({ visible: true })).toHaveCount(0, { timeout: 30_000 });
      await page.waitForTimeout(800);
      const { frames, waits } = await page.evaluate(() => {
        const { __frames, __waits } = window as unknown as Watched;

        return { frames: __frames, waits: __waits };
      });

      expect(waits).toBeLessThanOrEqual(1);
      // What stood before the press is content too.
      expect(frames.join(" ")).toMatch(/^(content ?)?(unseen ?)?(shown ?)?(content)?$/u);
    }

    /** The answers of the shop take long from now on; what was loaded ahead is there already. */
    const slowAnswers = (page: Page) =>
      page.route("**/*", async (route) => {
        const headers = route.request().headers();
        const isAnswer = (headers.rsc !== undefined && headers["next-router-prefetch"] === undefined) || route.request().url().includes("/rpc/");

        if (isAnswer) await new Promise((resolve) => setTimeout(resolve, 1200));
        await route.fallback();
      });

    const presses = [
      { from: "/contact", to: "/" },
      { from: "/", to: "/shop" },
      { from: "/shop/c/bags", to: sample.product },
      { from: "/", to: "/cart" },
      { from: "/", to: "/blogs" },
      { from: "/blogs", to: sample.article },
      { from: "/", to: "/terms" },
      { from: "/", member: "09130000117", to: "/profile" },
      { from: "/", to: "/privacy" },
      { from: "/", to: "/contact" },
      { from: "/cart", member: "09130000117", to: "/checkout" },
    ];

    for (const { from, member, to } of presses) {
      test(`draws one skeleton from the press on ${from} to ${to}`, async ({ page }) => {
        const leave = member === undefined ? null : await buyer(page, member);

        try {
          await watch(page);
          await arrive(page, from);
          const link = to === sample.product
            ? await openQuickView(page, to)
            : to === "/checkout"
              ? page.getByRole("button", { name: "تأیید سبد خرید و ادامه" })
              : page.locator(`a[href="${to}"]`).filter({ visible: true }).first();

          await link.scrollIntoViewIfNeeded();
          await page.waitForLoadState("networkidle");
          await slowAnswers(page);
          await forget(page);
          await link.evaluate((element: HTMLElement) => element.click());
          await page.waitForURL(`**${to}`);
          await expectOneSkeleton(page);
        } finally {
          await page.unrouteAll({ behavior: "ignoreErrors" });
          await leave?.();
        }
      });
    }
  });
});

test.describe("the sheet of a product stays open when the page still glides at the press", () => {
  test.use(phone);

  // The sheet rides on the page while it opens: a page that went on under it would carry it off the screen, which closes it.
  for (const wait of [0, 60, 120]) {
    test(`${wait} ms into the glide`, async ({ page }) => {
      await arrive(page, "/shop");
      await page.evaluate(() => window.scrollTo({ behavior: "instant", top: 1600 }));
      const { pressedAt, stoodAt } = await page.evaluate(async (ms) => {
        const frame = () => new Promise((resolve) => requestAnimationFrame(resolve));

        window.scrollTo({ behavior: "smooth", top: 0 });
        await new Promise((resolve) => setTimeout(resolve, ms));
        document.querySelector<HTMLElement>('main h3 a[href^="/shop/"]')?.click();
        const atPress = scrollY;

        // The browser paints a frame ahead of what the page knows, so the place is settled in the second one.
        await frame();
        await frame();

        return { pressedAt: atPress, stoodAt: scrollY };
      }, wait);

      expect(pressedAt).toBeGreaterThan(200);
      await expect(page.getByRole("dialog").locator('a[href^="/shop/"]')).toBeVisible();
      await page.waitForTimeout(1000);
      await expect(page.getByRole("dialog")).toBeInViewport();
      expect(await page.evaluate(() => scrollY)).toBe(stoodAt);
    });
  }
});

test("a press that starts far down the page lands at the top of the next one, without a glide", async ({ page }) => {
  await arrive(page, "/shop");
  await page.evaluate(() => window.scrollTo({ behavior: "instant", top: 1200 }));
  await page.evaluate(() => {
    const seen: number[] = [];

    Object.assign(window, { __tops: seen });
    const look = () => {
      if (location.pathname !== "/shop") seen.push(Math.round(scrollY));
      if (seen.length < 5) requestAnimationFrame(look);
    };

    look();
  });
  const card = page.locator('main [data-focus-key=results] a[href^="/shop/"]').filter({ visible: true }).last();

  await (await openQuickView(page, await card.getAttribute("href") as string)).click();
  await expect.poll(() => page.evaluate(() => (window as unknown as { __tops: number[] }).__tops.length)).toBe(5);
  expect(await page.evaluate(() => (window as unknown as { __tops: number[] }).__tops)).toEqual([0, 0, 0, 0, 0]);
});

test("one Back leaves a page that was opened from the menu", async ({ browser }) => {
  const context = await browser.newContext({ ...phone, ignoreHTTPSErrors: true });
  const page = await context.newPage();

  await arrive(page, "/");
  await page.getByRole("button", { name: /منو/u }).first().tap();
  await page.getByRole("dialog").locator('a[href="/shop"]').first().tap();
  await page.waitForURL("**/shop");
  await expect(page.locator("main [data-focus-key=results] a").filter({ visible: true }).first()).toBeVisible();
  await page.goBack();
  await expect(page).toHaveURL(/:\d+\/$/u);
  // The entry that the menu left has the same address, and the page steps over it by itself. Going forward meanwhile would
  // race with that step, which no visitor is fast enough for.
  await page.waitForFunction(() => !(history.state as { overlayActive?: boolean } | null)?.overlayActive);
  await page.goForward();
  await expect(page).toHaveURL(/\/shop$/u);
  await context.close();
});

test.describe("the filters of the shop", () => {
  const sort = (page: Page, value: string) => page.locator(`[data-focus-key="sort:${value}"]`).filter({ visible: true });
  const search = (page: Page) => page.locator("aside").getByRole("textbox", { name: "جستجو در محصولات" });
  /** A category or a brand of the panel; the first one is «all». */
  const second = (page: Page, all: string) => page.locator("aside").locator(`div:has(> button:text-is("${all}")) > button`).nth(1);

  test("keep the focus, the place and the shell of the page across the first press", async ({ page }) => {
    let documents = 0;

    await arrive(page, "/shop");
    page.on("request", (request) => {
      if (request.isNavigationRequest()) documents += 1;
    });
    const brand = second(page, "همه");

    // The page glides to a control that takes the focus; the place counts once it rests.
    await brand.evaluate((element: HTMLElement) => element.scrollIntoView({ behavior: "instant", block: "center" }));
    await brand.focus();
    const place = await page.evaluate(() => scrollY);

    await page.keyboard.press("Space");
    await page.waitForURL("**/shop/results?brand=*");
    await expect(brand).toHaveAttribute("aria-pressed", "true");
    await expect(brand).toBeFocused();
    expect(await page.evaluate(() => scrollY)).toBe(place);
    await sort(page, "price-asc").focus();
    await page.keyboard.press("Enter");
    await page.waitForURL(/sort=price-asc/u);
    await expect(sort(page, "price-asc")).toBeFocused();
    expect(documents).toBe(0);
  });

  test("take a second press before the first one is answered", async ({ page }) => {
    await arrive(page, "/shop");
    // Both inside the page, so that nothing arrives in between.
    await page.evaluate(() => {
      const shown = (selector: string) =>
        [...document.querySelectorAll<HTMLElement>(selector)].find((element) => element.getClientRects().length > 0);

      shown("aside input[type=checkbox]")?.click();
      setTimeout(() => shown('[data-focus-key="sort:price-desc"]')?.click(), 0);
    });
    await expect(page).toHaveURL(/inStock=1&sort=price-desc/u);
  });

  test("lead back to the stored page when all are taken off", async ({ page }) => {
    await arrive(page, "/shop/results?inStock=1");
    await page.getByRole("button", { name: "پاک‌کردن فیلترها" }).click();
    await expect(page).toHaveURL(/\/shop$/u);
  });

  test("show the products of a category in place, and all of them after a second press", async ({ page }) => {
    const category = page.locator('main section[aria-label="دسته‌بندی‌ها"] button').first();

    await arrive(page, "/shop");
    await category.click();
    await expect(page).toHaveURL(/\/shop\/c\/[^/]+$/u);
    await expect(category).toHaveAttribute("aria-pressed", "true");
    await category.click();
    await expect(page).toHaveURL(/\/shop$/u);
  });

  test("keep words that are typed across the change of the page", async ({ page }) => {
    await arrive(page, "/shop");
    await search(page).click();
    await page.keyboard.type("شیر کم چرب", { delay: 150 });
    await expect(page).toHaveURL(/results\?q=/u);
    await expect(search(page)).toBeFocused();
    await expect(search(page)).toHaveValue("شیر کم چرب");
  });

  test("give the focus back after the sheet of a phone, which counts the products", async ({ browser }) => {
    const context = await browser.newContext({ ...phone, ignoreHTTPSErrors: true });
    const page = await context.newPage();

    await arrive(page, "/shop");
    const trigger = page.locator("main").getByRole("button", { exact: true, name: "فیلترها" });

    await trigger.focus();
    await page.keyboard.press("Enter");
    // The sheet rises for a moment.
    await page.waitForTimeout(600);
    await page.getByRole("dialog").getByText("فقط موجود").tap();
    await page.waitForURL(/inStock=1/u);
    await page.getByRole("dialog").getByRole("button", { name: /مشاهده .* کالا/u }).press("Enter");
    await expect(trigger).toBeFocused();
    await context.close();
  });
});

test("the sign-in form stands in the page itself and keeps the way back", async ({ page, request }) => {
  expect(await (await request.get("/auth")).text()).toContain("<input");
  await page.goto("/auth?return=%2Fcheckout");
  await page.waitForLoadState("networkidle");
  await page.getByRole("textbox", { name: "شماره موبایل" }).fill("09130000117");
  await page.getByRole("button", { name: "ورود با رمز عبور" }).click();
  await expect(page.getByRole("button", { name: "فراموشی رمز عبور" })).toBeVisible();
  await expect(page).toHaveURL(/return=%2Fcheckout$/u);
});

test("a line that drops right after the load leaves the page as it is, and the closed parts work once it is back", async ({ browser }) => {
  const context = await browser.newContext({ ...phone, ignoreHTTPSErrors: true });
  const page = await context.newPage();
  let isLineDown = false;

  await page.route(/\/_next\/static\/.*\.js/u, (route) => (isLineDown ? route.abort() : route.continue()));
  page.once("load", () => {
    isLineDown = true;
  });
  await page.goto(sample.product);
  await page.waitForTimeout(4_000);
  await expect(header(page)).toBeVisible();
  await expect(page.locator("main h1").filter({ visible: true })).not.toHaveText(/مشکلی/u);
  await page.getByRole("button", { name: /منو/u }).first().tap();
  await page.waitForTimeout(1_500);
  isLineDown = false;
  await page.getByRole("button", { name: /منو/u }).first().tap();
  await expect(page.getByRole("dialog").locator('a[href="/shop"]').first()).toBeVisible();
  await context.close();
});

test("text that was typed into the search field before React came is still there afterwards", async ({ page }) => {
  await page.route(/\/_next\/static\/.*\.js/u, async (route) => {
    if (await page.evaluate(() => document.readyState === "complete").catch(() => false)) {
      await new Promise((resolve) => {
        setTimeout(resolve, 1_500);
      });
    }
    await route.continue();
  });
  await page.goto("/contact");
  const field = page.locator('[data-site-header] input[name="q"]').filter({ visible: true });

  // React shows a neutral header for the first moment, with a field of its own.
  await page.waitForFunction(() => document.querySelector('template[id^="B:"]') === null);
  await field.fill("کیف");
  await page.keyboard.press("Tab");
  await page.waitForLoadState("networkidle");
  await page.waitForTimeout(2_500);
  await expect(field).toHaveValue("کیف");
});

test.describe("the listing answers a press", () => {
  const results = (page: Page) => page.locator('main [data-focus-key="results"]').filter({ visible: true });
  /** The products of the results, or the message that there are none. */
  const products = (page: Page) => results(page).locator("[data-results-body]");
  /** Where the top of the results stands below the end of the site bar. */
  const belowBar = (page: Page) => page.evaluate(() => {
    const top = [...document.querySelectorAll('main [data-focus-key="results"]')].find((element) => element.getClientRects().length > 0)?.getBoundingClientRect().top ?? Number.NaN;
    const bar = Math.max(0, ...[...document.querySelectorAll("[data-site-bar]")].map((element) => element.getBoundingClientRect().bottom));

    return Math.round(top - bar);
  });
  /** Every further answer of the listing takes a second. */
  const holdAnswers = (page: Page) => page.route("**/shop**", async (route) => {
    if (route.request().headers().rsc) await new Promise((resolve) => setTimeout(resolve, 1000));
    await route.fallback();
  });

  test("shows within 300 ms that the products are on their way", async ({ page }) => {
    await arrive(page, "/shop");
    await holdAnswers(page);
    const sort = page.locator('[data-focus-key="sort:price-asc"]').filter({ visible: true });
    const waited = await sort.evaluate((button: HTMLElement) => new Promise<number>((resolve) => {
      const start = performance.now();
      const look = () => {
        const section = button.closest('[data-focus-key="results"]');
        const body = section?.querySelector("[data-results-body]");
        const dimmed = section?.getAttribute("aria-busy") === "true" && body != null && Number(getComputedStyle(body).opacity) < 1;

        if (dimmed || performance.now() - start > 900) resolve(Math.round(performance.now() - start));
        else requestAnimationFrame(look);
      };

      button.click();
      look();
    }));

    test.info().annotations.push({ description: String(waited), type: "ms to the sign of waiting" });
    expect(waited).toBeLessThanOrEqual(300);
    await expect(products(page)).toHaveCSS("opacity", "0.6");
    await expect(sort).toHaveCSS("opacity", "1");
    // Read in the very moment in which the wait ends: the products are back at once, without a fade.
    const back = await results(page).evaluate((section) => new Promise<{ fading: number; opacity: string }>((resolve) => {
      new MutationObserver((_, observer) => {
        const body = section.querySelector("[data-results-body]");

        if (section.getAttribute("aria-busy") === "true" || !body) return;
        observer.disconnect();
        resolve({ opacity: getComputedStyle(body).opacity, fading: body.getAnimations().length });
      }).observe(section, { attributeFilter: ["aria-busy"] });
    }));

    expect(back).toEqual({ fading: 0, opacity: "1" });
    await expect(page).toHaveURL(/sort=price-asc/u);
  });

  test("starts the sideways row of a phone at its first card after a press", async ({ browser }) => {
    const context = await browser.newContext({ ...phone, ignoreHTTPSErrors: true });
    const page = await context.newPage();

    await arrive(page, "/shop/results?inStock=1");
    const row = products(page).locator("> div").first();

    // In right-to-left the row scrolls below zero.
    await row.evaluate((element) => element.scrollBy({ behavior: "instant", left: -10_000 }));
    expect(await row.evaluate((element) => element.scrollLeft)).toBeLessThan(0);
    await page.locator('[data-focus-key="sort:price-asc"]').filter({ visible: true }).click();
    await page.waitForURL(/sort=price-asc/u);
    await expect(results(page)).not.toHaveAttribute("aria-busy", "true");
    await expect.poll(() => row.evaluate((element) => element.scrollLeft)).toBe(0);
    await context.close();
  });

  for (const [name, size] of [["phone", phone], ["desktop", { viewport: { height: 900, width: 1280 } }]] as const) {
    test(`shows the next page of products from its top, on a ${name}`, async ({ browser }) => {
      const context = await browser.newContext({ ...size, ignoreHTTPSErrors: true });
      const page = await context.newPage();

      await arrive(page, "/shop");
      const row = results(page).locator("[data-results-body] > div").first();

      // A visitor of a phone is at the end of the sideways row; in right-to-left it scrolls below zero.
      await row.evaluate((element) => element.scrollBy({ behavior: "instant", left: -10_000 }));
      const next = page.getByRole("link", { name: "صفحه ۲" });

      await next.scrollIntoViewIfNeeded();
      expect(await belowBar(page)).toBeLessThan(0);
      await next.click();
      await page.waitForURL(/page=2|\/page\/2/u);
      await expect(page.getByRole("link", { name: "صفحه ۲" })).toHaveAttribute("aria-current", "page");
      const place = await belowBar(page);

      test.info().annotations.push({ description: String(place), type: "px from the bar to the results after page 2" });
      expect(Math.abs(place - 12)).toBeLessThanOrEqual(1);
      expect(await row.evaluate((element) => element.scrollLeft)).toBe(0);
      await context.close();
    });
  }

  test("keeps the sheet of a phone and the page behind it where they are after a filter", async ({ browser }) => {
    const context = await browser.newContext({ ...phone, ignoreHTTPSErrors: true });
    const page = await context.newPage();

    await arrive(page, "/shop");
    const sheet = page.getByRole("dialog");
    const trigger = page.locator("main").getByRole("button", { exact: true, name: "فیلترها" });

    await hydrated(trigger);
    // As far as a visitor can be who still presses the button: the top of the results is just under the bar.
    // Twice: the bar of a phone is lower at the top of the page than further down.
    for (let turn = 0; turn < 2; turn += 1) await page.evaluate((by) => window.scrollBy({ behavior: "instant", top: by }), await belowBar(page) + 10);
    // Pressed in the page: a tap of Playwright would first scroll the button to another place.
    await trigger.evaluate((button: HTMLElement) => button.click());
    await page.waitForTimeout(600);
    expect(await belowBar(page)).toBeLessThan(0);
    const stoodAt = (await sheet.boundingBox())?.y;
    const stoodBelowBar = await belowBar(page);

    await holdAnswers(page);
    const show = sheet.getByRole("button", { name: /مشاهده .* کالا/u });

    await sheet.getByText("فقط موجود").tap();
    await expect(show).toHaveAttribute("data-pending", "true", { timeout: 300 });
    await expect(show).toHaveCSS("opacity", "0.6");
    await page.waitForURL(/inStock=1/u);
    await expect(show).not.toHaveAttribute("data-pending", "true");
    // Products are still to be seen, so the place stays.
    expect(await belowBar(page)).toBe(stoodBelowBar);
    await page.waitForTimeout(600);
    await expect(sheet).toBeInViewport();
    expect((await sheet.boundingBox())?.y).toBe(stoodAt);
    await show.tap();
    await expect(sheet).toBeHidden();
    await context.close();
  });

  test("forgets a press that Back abandons before its answer", async ({ page }) => {
    await page.clock.install();
    await arrive(page, "/shop/results?inStock=1");
    const first = page.getByRole("link", { name: "صفحه ۱" });
    const second = page.getByRole("link", { name: "صفحه ۲" });
    /** Goes to page 2 and down to its pages. */
    const toSecondPage = async () => {
      await second.click();
      await page.waitForURL(/page=2/u);
      await expect(second).toHaveAttribute("aria-current", "page");
      await first.scrollIntoViewIfNeeded();
    };
    /** Where Back leads, once the first page is there. */
    const backToFirstPage = async () => {
      await page.goBack();
      await expect(page).toHaveURL(/results\?inStock=1$/u);
      await expect(first).toHaveAttribute("aria-current", "page");
      await page.waitForTimeout(1500);

      return page.evaluate(() => scrollY);
    };

    await toSecondPage();
    const withoutPress = await backToFirstPage();

    await toSecondPage();
    // Minutes later Next.js has forgotten the first page, so a press to it waits for the server again. Back does not.
    await page.clock.fastForward("10:00");
    await holdAnswers(page);
    const held = page.waitForRequest((request) => {
      const headers = request.headers();

      return headers.rsc !== undefined && headers["next-router-prefetch"] === undefined && request.url().includes("inStock=1");
    });

    await first.click();
    await held;
    expect(await backToFirstPage()).toBe(withoutPress);
  });

  test("shows the message of an empty result to a visitor who is far down, on a desktop", async ({ browser }) => {
    const context = await browser.newContext({ ignoreHTTPSErrors: true, viewport: { height: 900, width: 1280 } });
    const page = await context.newPage();

    await arrive(page, "/shop");
    await page.evaluate(() => window.scrollTo({ behavior: "instant", top: 900 }));
    expect(await belowBar(page)).toBeLessThan(0);
    // The panel stays beside the products, so its search is at hand this far down.
    await page.locator("aside").getByRole("textbox", { name: "جستجو در محصولات" }).fill("zzzzzz");
    await page.waitForURL(/results\?q=/u);
    await expect(results(page).getByText("محصولی با این فیلترها یافت نشد.")).toBeInViewport();
    await context.close();
  });

  test("brings the chosen category into its row without scrolling the page", async ({ browser }) => {
    const context = await browser.newContext({ ...phone, ignoreHTTPSErrors: true });
    const page = await context.newPage();
    /** Whether the chosen item lies inside its row. */
    const inRow = (item: Element) => {
      const row = (item.parentElement ?? item).getBoundingClientRect();
      const { left, right } = item.getBoundingClientRect();

      return left >= row.left - 1 && right <= row.right + 1;
    };

    await arrive(page, "/shop/c/desk");
    const chosen = page.locator('main section[aria-label="دسته‌بندی‌ها"] button[aria-pressed="true"]').filter({ visible: true });

    await expect.poll(() => chosen.evaluate(inRow)).toBe(true);
    expect(await page.evaluate(() => scrollY)).toBe(0);
    await page.locator("main").getByRole("button", { exact: true, name: "فیلترها" }).tap();
    const chip = page.getByRole("dialog").getByRole("button", { exact: true, name: "میز کار" });

    await expect.poll(() => chip.evaluate(inRow)).toBe(true);
    expect(await page.evaluate(() => scrollY)).toBe(0);
    await context.close();
  });
});

test.describe("Back returns to the place at once", () => {
  for (const [name, size] of [["phone", phone], ["desktop", { viewport: { height: 900, width: 1280 } }]] as const) {
    test.describe(name, () => {
      test.use(size);

      test("to the home page", async ({ page }) => {
        await arrive(page, "/");
        const link = page.locator('footer a[href="/shop"]').filter({ visible: true }).first();

        await link.scrollIntoViewIfNeeded();
        const place = await page.evaluate(() => scrollY);

        expect(place).toBeGreaterThan(500);
        await link.click();
        await page.waitForURL("**/shop");
        await page.waitForLoadState("networkidle");
        const ms = await page.evaluate((to) => new Promise<number>((done) => {
          addEventListener("popstate", () => {
            const start = performance.now();
            const look = () => {
              if (location.pathname === "/" && Math.abs(scrollY - to) <= 2) done(performance.now() - start);
              else if (performance.now() - start > 3000) done(Number.POSITIVE_INFINITY);
              else requestAnimationFrame(look);
            };

            requestAnimationFrame(look);
          }, { once: true });
          history.back();
        }), place);

        expect(ms).toBeLessThan(100);
      });
    });
  }
});

/** What a press may change, of the control and of what it holds. */
const drawn = (control: Locator) =>
  control.evaluate((element) => [element, ...element.querySelectorAll("*")].slice(0, 4).map((node) => {
    const style = getComputedStyle(node);

    return [style.scale, style.opacity, style.transform].join();
  }).join());

/** Holds the mouse on the control, gives the time to the first change of its look, and lets go beside it. */
async function pressTime(page: Page, control: Locator): Promise<number> {
  await control.hover();
  await page.waitForTimeout(500);
  await control.evaluate((element) => {
    const read = () => [element, ...element.querySelectorAll("*")].slice(0, 4).map((node) => {
      const style = getComputedStyle(node);

      return [style.scale, style.opacity, style.transform].join();
    }).join();
    const before = read();

    Object.assign(window, {
      __press: new Promise<number>((done) => addEventListener("mousedown", (event) => {
        const look = () => {
          if (read() !== before) done(performance.now() - event.timeStamp);
          else if (performance.now() - event.timeStamp > 1000) done(Number.POSITIVE_INFINITY);
          else requestAnimationFrame(look);
        };

        requestAnimationFrame(look);
      }, { capture: true, once: true })),
    });
  });
  await page.mouse.down();
  const ms = await page.evaluate(() => (window as unknown as { __press: Promise<number> }).__press);

  await page.mouse.move(2, 400);
  await page.mouse.up();

  return ms;
}

const transitions = (control: Locator) => control.evaluate((element) => getComputedStyle(element).transitionProperty.split(", "));

test.describe("a press gets an answer", () => {
  const controls = [
    { address: "/shop", control: (page: Page) => page.locator('section[aria-label="دسته‌بندی‌ها"] button').nth(1), name: "a category tile", size: { height: 844, width: 390 } },
    { address: "/shop", control: (page: Page) => page.locator('aside button[aria-pressed="false"]').first(), name: "a filter chip", size: { height: 900, width: 1280 } },
    { address: "/", control: (page: Page) => page.locator('footer a[href="/shop"]').first(), name: "a link of the footer", size: { height: 844, width: 390 } },
    { address: "/", control: (page: Page) => page.locator('[data-site-header] a[href="/"]').filter({ visible: true }).first(), name: "the logo", size: { height: 900, width: 1280 } },
    { address: "/shop", control: (page: Page) => page.locator('main button[aria-label^="مشاهده جزئیات"]').first(), name: "the photo of a card", size: { height: 900, width: 1280 } },
  ];

  for (const { address, control, name, size } of controls) {
    test(`${name}, on a slow processor`, async ({ page }) => {
      await page.setViewportSize(size);
      await arrive(page, address);
      const target = control(page);

      await target.scrollIntoViewIfNeeded();
      const session = await page.context().newCDPSession(page);

      await session.send("Emulation.setCPUThrottlingRate", { rate: 4 });
      expect(await pressTime(page, target)).toBeLessThan(100);
    });
  }

  test("a control with a change of colour of its own keeps it beside the press", async ({ page }) => {
    await page.setViewportSize({ height: 900, width: 1280 });
    await arrive(page, "/");

    for (const control of [page.locator('footer a[href="/shop"]').first(), page.locator('[data-site-header] a[href="/"]').filter({ visible: true }).first()]) {
      expect(await transitions(control)).toEqual(expect.arrayContaining(["color", "background-color", "opacity", "scale"]));
    }
  });

  test("a button inside a card presses alone, and a card presses as one", async ({ page }) => {
    await page.goto("/auth?return=%2Fprofile%3Ftab%3Daddresses");
    await fillSignIn(page, "09130000117");
    await page.waitForURL("**/profile?tab=addresses");
    await page.waitForLoadState("networkidle");
    const card = page.locator('main [role="button"][aria-pressed]').first();

    await expect(card).toBeVisible();
    await page.mouse.move(0, 0);
    await pressTime(page, card.locator("button").first());
    const rest = await drawn(card);

    await card.locator("button").first().hover();
    await page.mouse.down();
    await page.waitForTimeout(250);
    expect(await card.evaluate((element) => getComputedStyle(element).scale)).toBe("none");
    await page.mouse.move(2, 400);
    await page.mouse.up();
    await page.waitForTimeout(250);
    expect(await drawn(card)).toBe(rest);
    await card.locator("p").first().hover();
    await page.mouse.down();
    await expect.poll(() => card.evaluate((element) => getComputedStyle(element).scale)).toBe("0.97");
    await page.mouse.move(2, 400);
    await page.mouse.up();
  });
});

/** The two forms of a scale, read while the mouse is held on the control. The mouse lets go beside it. */
async function heldScale(page: Page, control: Locator) {
  await control.hover();
  await page.mouse.down();
  await page.waitForTimeout(300);
  const held = await control.evaluate((element) => ({ scale: getComputedStyle(element).scale, transform: getComputedStyle(element).transform }));

  await page.mouse.move(2, 400);
  await page.mouse.up();

  return held;
}

test.describe("a press on a computer", () => {
  test.use({ viewport: { height: 900, width: 1280 } });

  test("a disabled button does not answer", async ({ page }) => {
    await arrive(page, "/shop");
    const tile = page.locator('section[aria-label="دسته‌بندی‌ها"] button').nth(1);

    await tile.evaluate((element: HTMLButtonElement) => {
      element.disabled = true;
    });
    expect((await heldScale(page, tile)).scale).toBe("none");
  });

  test("a button of HeroUI is scaled once", async ({ page }) => {
    await arrive(page, "/shop");
    const button = page.locator("main button.button", { hasText: "افزودن به سبد" }).first();

    await button.scrollIntoViewIfNeeded();
    expect(await heldScale(page, button)).toEqual({ scale: "none", transform: "matrix(0.97, 0, 0, 0.97, 0, 0)" });
  });

  test("a product that comes into the dialog has its height in the first frame", async ({ page }) => {
    await arrive(page, "/shop");
    await page.evaluate(() => {
      Object.assign(window, {
        __heights: new Promise<[number, number]>((done) => {
          const watcher = new MutationObserver(() => {
            const part = document.querySelector<HTMLElement>('[role="dialog"] .unfold');

            if (!part) return;
            watcher.disconnect();
            requestAnimationFrame(() => {
              const first = part.offsetHeight;

              setTimeout(() => done([first, part.offsetHeight]), 600);
            });
          });

          watcher.observe(document.body, { childList: true, subtree: true });
        }),
      });
    });
    await page.locator('main h3 a[href^="/shop/"]').filter({ visible: true }).first().click();
    const [first, last] = await page.evaluate(() => (window as unknown as { __heights: Promise<[number, number]> }).__heights);

    expect(last).toBeGreaterThan(0);
    expect(first).toBe(last);
  });
});

test.describe("with reduced motion", () => {
  test.use({ ...phone, contextOptions: { reducedMotion: "reduce" } });

  test("the rows of the reviews are scrolled by hand to the last one, and show each review once", async ({ page }) => {
    await arrive(page, "/");
    const row = page.locator(".marquee-container").first();

    await row.scrollIntoViewIfNeeded();
    expect(await row.evaluate((element) => getComputedStyle(element).overflowX)).toBe("auto");
    const last = row.locator("article").filter({ visible: true }).last();

    await expect(row.locator("[aria-hidden] article").first()).toBeHidden();
    await row.evaluate((element) => element.scrollTo({ behavior: "instant", left: element.scrollWidth }));
    await expect(last).toBeInViewport({ ratio: 0.9 });
  });
});
