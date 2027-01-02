import { expect, type Locator, type Page, type Request, test } from "@playwright/test";

import { warmedUp } from "../scripts/rig/stack.mjs";
import { fillSignIn, hydrated, phone, sample } from "./_storefront";

/** One animation frame of a backdrop; `null` when it is not in the page. */
type Frame = { filter: string; isClosed: boolean; opacity: string } | null;
/**
 * One CSS fade of that backdrop: its length, the opacity of every keyframe, its easing, and whether the backdrop left the page
 * while a visible part was still to come.
 */
type Fade = { duration: number; easing: string; isCut: boolean; opacities: number[] };
type Recording = { fades: Fade[]; frames: Frame[] };
type Recorder = Window & { __fades: (Omit<Fade, "isCut"> & { isCut: Promise<boolean> })[]; __frames: Frame[]; __recording?: object };
type Kind = "modal" | "sheet";

const panels = { modal: '[data-slot="modal-dialog"]', sheet: '[data-slot="sheet-content"]' };

/** The lengths of the requirement in milliseconds. A sheet from the side, as the menu, leaves sooner. */
const lengths = { in: 300, out: 200, outSide: 150 };
/** What the style sheet eases each fade with. A `linear()` easing, which can rest or jump, is none of them. */
const easings = { modal: "cubic-bezier(0, 0, 0.2, 1)", sheet: "ease-out" };

const sheets = {
  product: { close: "بستن مشخصات محصول", from: "/shop", open: "main a[href='/shop/round-wall-clock']" },
  menu: { close: "بستن منو", from: "/", open: 'button[aria-label="باز کردن منو"]', out: lengths.outSide },
  filters: { close: "بستن فیلترها", from: "/shop", open: '[data-focus-key="filters"]' },
  "sign-in": { before: 'button[aria-label="باز کردن منو"]', close: "بستن پنجره ورود", from: "/", open: '[data-slot="sheet-content"] a:has-text("ورود / ثبت‌نام")' },
};

const visible = (page: Page, selector: string) => page.locator(selector).filter({ visible: true }).first();

/** Opens the page and waits until React took over the control that opens the overlay. */
async function arrive(page: Page, address: string, opener: string) {
  await page.goto(address);
  await page.waitForLoadState("networkidle");
  await hydrated(visible(page, opener));
}

/** Records, frame by frame, the backdrop that the next press brings, or with `isClosing` the one that it takes away, and its fades. */
async function record(page: Page, kind: Kind, isClosing = false) {
  await page.evaluate(({ isClosing, selector }) => {
    const recorder = window as unknown as Recorder;
    const old = new Set(document.querySelectorAll(selector));
    let backdrop = isClosing ? [...old].at(-1) : undefined;

    // The loop of an earlier recording still has one frame to come: it must not go on into this one.
    const recording = {};
    const seen = new Set<Animation>();

    recorder.__fades = [];
    recorder.__frames = [];
    recorder.__recording = recording;
    const look = () => {
      if (recorder.__recording !== recording) return;
      backdrop ??= [...document.querySelectorAll(selector)].find((element) => !old.has(element));
      if (backdrop?.isConnected) {
        const style = getComputedStyle(backdrop);
        const isClosed = backdrop.closest("[data-closed], [data-exiting]") !== null;

        recorder.__frames.push({ filter: style.backdropFilter, isClosed, opacity: style.opacity });
        // The browser lists a fade from its first frame on, however slow the machine draws the others.
        for (const animation of backdrop.getAnimations()) {
          const effect = animation.effect as KeyframeEffect;

          const keyframes = effect.getKeyframes();

          if (seen.has(animation) || !keyframes.some((keyframe) => "opacity" in keyframe)) continue;
          seen.add(animation);
          const duration = Number(effect.getComputedTiming().duration);
          let start = Number.POSITIVE_INFINITY;

          void animation.ready.then(() => {
            start = Number(animation.startTime);
          });
          // A fade rejects when its backdrop leaves before the end. In the last tenth the ease-out has under 2 % of dim left,
          // and the side sheet leaves there; a fade that is left earlier is seen to jump.
          recorder.__fades.push({
            duration,
            // A transition carries its easing on the effect, an animation on its keyframes; the rest of both is linear.
            easing: [...new Set([effect.getTiming().easing, ...keyframes.map((keyframe) => keyframe.easing)])].filter((easing) => easing !== "linear").join(),
            opacities: keyframes.map((keyframe) => Number(keyframe.opacity)),
            isCut: animation.finished.then(() => false, () => performance.now() - start < 0.9 * duration),
          });
        }
      } else if (backdrop) recorder.__frames.push(null);
      requestAnimationFrame(look);
    };

    look();
  }, { isClosing, selector: `[data-slot="${kind}-backdrop"]` });
}

function stopRecording(page: Page): Promise<Recording> {
  return page.evaluate(async () => {
    const recorder = window as unknown as Recorder;

    delete recorder.__recording;
    const fades = await Promise.all(recorder.__fades.map(async (fade) => ({ ...fade, isCut: await fade.isCut })));

    return { fades, frames: recorder.__frames };
  });
}

/** Waits until the newest panel keeps its place for five frames, and says what was missing when it never does. */
async function stands(page: Page, kind: Kind) {
  await page.evaluate((selector) => new Promise<void>((resolve, reject) => {
    let at = "";
    let still = 0;
    let isLate = false;
    const limit = setTimeout(() => {
      isLate = true;
      reject(new Error(at === "" ? `no ${selector} came within 20 s` : `${selector} was still moving after 20 s, at ${at}`));
    }, 20_000);
    const look = () => {
      const box = [...document.querySelectorAll(selector)].at(-1)?.getBoundingClientRect();
      const place = box ? `${Math.round(box.left)},${Math.round(box.top)}` : "";

      still = place !== "" && place === at ? still + 1 : 0;
      at = place;
      if (still === 5) {
        clearTimeout(limit);
        resolve();
      } else if (!isLate) requestAnimationFrame(look);
    };

    requestAnimationFrame(look);
  }), panels[kind]);
}

/** Presses the opener and records until the overlay stands and the dim has come. */
async function open(page: Page, kind: Kind, opener: Locator) {
  await record(page, kind);
  await opener.click();
  await page.waitForFunction(() => (window as unknown as Recorder).__frames.length > 0);
  await stands(page, kind);
  await page.evaluate(() => Promise.all((window as unknown as Recorder).__fades.map((fade) => fade.isCut)));
  // Still recording: a dim that drops a moment after it has come is seen.
  await page.waitForTimeout(300);

  return stopRecording(page);
}

/** Presses the close button and records until the backdrop has left the page. */
async function close(page: Page, kind: Kind, name: string) {
  await record(page, kind, true);
  await page.getByRole("button", { exact: true, name }).click();
  await page.waitForFunction(() => (window as unknown as Recorder).__frames.at(-1) === null);

  return stopRecording(page);
}

const present = (frames: Frame[]) => frames.filter((frame) => frame !== null);

/**
 * The dim comes and goes by one fade over its whole way, so it passes through every value between. No frames are counted:
 * how many a machine draws says how fast it is, not how the dim moves.
 */
function expectGradual(kind: Kind, opening: Recording, closing: Recording, out = lengths.out) {
  const frames = present([...opening.frames, ...closing.frames]);
  const easing = easings[kind];

  expect([...new Set(frames.map((frame) => frame.filter))], "the blur never switches").toEqual(["blur(8px)"]);
  expect(opening.fades, "the dim comes by one whole fade").toEqual([{ duration: lengths.in, easing, isCut: false, opacities: [0, 1] }]);
  expect(closing.fades, "the dim goes by one whole fade").toEqual([{ duration: out, easing, isCut: false, opacities: [1, 0] }]);
  expect(opening.frames.at(-1)?.opacity).toBe("1");
}

/** Puts a finger down on the control, asks meanwhile, and lifts it: a tap in two halves. */
async function hold(page: Page, control: Locator, meanwhile: () => Promise<void>) {
  const point = await control.evaluate(async (element) => {
    const centre = () => {
      const { height, width, x, y } = element.getBoundingClientRect();

      return { x: x + width / 2, y: y + height / 2 };
    };
    const isHit = () => element.contains(document.elementFromPoint(centre().x, centre().y));

    // Only when the finger cannot reach it: a scroll also moves the page behind an open sheet, and the sheet follows one
    // frame later. Not the smooth scroll of the page: a finger that lands while it runs presses another place.
    if (!isHit()) {
      element.scrollIntoView({ behavior: "instant", block: "center" });
      await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
    }

    return isHit() ? centre() : null;
  });

  if (!point) throw new Error("the finger would land on something else");
  const finger = await page.context().newCDPSession(page);

  await finger.send("Input.dispatchTouchEvent", { touchPoints: [point], type: "touchStart" });
  await meanwhile();
  await finger.send("Input.dispatchTouchEvent", { touchPoints: [], type: "touchEnd" });
}

/** Signs in as a member of the sample shop and stays on `address`. */
async function signIn(page: Page, mobile: string, address: string) {
  await page.goto(`/auth?return=${encodeURIComponent(address)}`);
  await fillSignIn(page, mobile);
  await page.waitForURL(`**${address}`);
  await page.waitForLoadState("networkidle");
}

const hasFinger = (page: Page) => page.evaluate(() => window.matchMedia("(hover: none) and (pointer: coarse)").matches);

/**
 * Waits until the message with this title stands, and expects it, with those behind it, clear of the button that closes the
 * sheet: no message touches it, and a finger at its middle reaches it.
 */
async function expectClearOfClose(page: Page, title: string, name: string) {
  const message = page.locator('[data-slot="toast"][data-frontmost="true"]');
  const close = page.getByRole("button", { exact: true, name });

  await expect(message).toContainText(title);
  await expect.poll(() => message.evaluate((element) => element.getAnimations().length + (element.parentElement?.getAnimations().length ?? 0))).toBe(0);
  const button = await close.boundingBox();

  if (!button) throw new Error(`${title}: the close button is not shown`);

  for (const toast of await page.locator('[data-slot="toast"]').all()) {
    const box = await toast.boundingBox();

    if (!box) throw new Error(`${title}: a message is not shown`);
    const isApart = box.y + box.height <= button.y || box.x + box.width <= button.x || box.x >= button.x + button.width || box.y >= button.y + button.height;

    expect.soft(isApart, `${title}: the message ${JSON.stringify(box)} and the close button ${JSON.stringify(button)}`).toBe(true);
  }
  expect(await close.evaluate((element) => {
    const { height, left, top, width } = element.getBoundingClientRect();

    return element.contains(document.elementFromPoint(left + width / 2, top + height / 2));
  }), `${title}: the close button takes the press`).toBe(true);
}

test.beforeAll(() => warmedUp());

test.describe("on a phone", () => {
  test.use(phone);

  for (const [name, sheet] of Object.entries(sheets)) {
    test(`the blur and the dim of a sheet come and go gradually: ${name}`, async ({ page }) => {
      const before = "before" in sheet ? sheet.before : undefined;

      await arrive(page, sheet.from, before ?? sheet.open);
      expect(await hasFinger(page), "the test has a finger").toBe(true);
      if (before) await open(page, "sheet", visible(page, before));
      const opening = await open(page, "sheet", visible(page, sheet.open));
      const closing = await close(page, "sheet", sheet.close);

      expectGradual("sheet", opening, closing, "out" in sheet ? sheet.out : undefined);
    });
  }

  // The filter sheet is not here: its code comes with the page.
  for (const name of ["product", "menu", "sign-in"] as const) {
    test(`a finger that is still down already fetches the code of a sheet: ${name}`, async ({ page }) => {
      const sheet = sheets[name];
      const before = "before" in sheet ? sheet.before : undefined;
      const asked: string[] = [];
      const pending = new Set<Request>();

      // The browser never gets its quiet moment, so no part comes ahead of a press.
      await page.addInitScript(() => {
        window.requestIdleCallback = () => 0;
      });
      await arrive(page, sheet.from, before ?? sheet.open);
      if (before) await open(page, "sheet", visible(page, before));
      await page.waitForLoadState("networkidle");
      page.on("request", (request) => {
        if (request.resourceType() !== "script") return;
        asked.push(request.url());
        pending.add(request);
      });
      page.on("requestfinished", (request) => pending.delete(request));

      await hold(page, visible(page, sheet.open), async () => {
        // The finger stays down as long as this takes, so a slow machine does not change what is tested.
        await expect.poll(() => asked.length, { timeout: 15_000 }).toBeGreaterThan(0);
        await expect.poll(() => pending.size, { timeout: 15_000 }).toBe(0);
        // A part may ask for a second one once it has run.
        await page.waitForTimeout(1_000);
        // From here no script arrives: the sheet opens with what came while the finger was down.
        await page.route("**/*.js", (route) => route.abort());
      });

      await expect(page.getByRole("button", { exact: true, name: sheet.close })).toBeVisible();
    });
  }

  test("a message of two lines and of one leaves the close button of the product sheet free", async ({ page }) => {
    const { close, from, open: opener } = sheets.product;

    await arrive(page, from, opener);
    await open(page, "sheet", visible(page, opener));
    await page.locator(panels.sheet).getByRole("button", { name: "افزودن به سبد خرید" }).tap();
    await expectClearOfClose(page, "به سبد خرید اضافه شد", close);
    const message = page.locator('[data-slot="toast"][data-frontmost="true"]');

    expect((await message.boundingBox())?.height, "a message of two lines").toBeGreaterThan(60);
    await page.locator(panels.sheet).getByRole("button", { name: "حذف از سبد خرید" }).tap();
    await expectClearOfClose(page, "کالا از سبد خرید حذف شد", close);
    expect((await message.boundingBox())?.height, "a message of one line").toBeLessThanOrEqual(60);
  });

  test("a message that is there when the sign-in sheet opens leaves its close button free", async ({ page }) => {
    const { before, close, open: opener } = sheets["sign-in"];
    const { close: closeProduct, from, open: product } = sheets.product;

    // The messages come from the product sheet: nothing in the sign-in says one of one line and stays open.
    await arrive(page, from, product);
    for (const [press, title] of [["افزودن به سبد خرید", "به سبد خرید اضافه شد"], ["حذف از سبد خرید", "کالا از سبد خرید حذف شد"]] as const) {
      await open(page, "sheet", visible(page, product));
      await page.locator(panels.sheet).getByRole("button", { name: press }).tap();
      await expect(page.locator('[data-slot="toast"][data-frontmost="true"]')).toContainText(title);
      await page.getByRole("button", { exact: true, name: closeProduct }).tap();
      await expect(page.locator(panels.sheet)).toHaveCount(0);
      await visible(page, before).tap();
      await visible(page, opener).tap();
      await stands(page, "sheet");
      await expectClearOfClose(page, title, close);
      await page.getByRole("button", { exact: true, name: close }).tap();
      await expect(page.locator(panels.sheet)).toHaveCount(0);
    }
  });

  // The message is measured before the sheet is there, and keeps that height.
  test("the message of a guest's heart leaves the close button of the sign-in sheet free", async ({ page }) => {
    const heart = page.getByRole("main").getByRole("button", { name: "افزودن به علاقه‌مندی" }).filter({ visible: true }).first();

    await page.goto(sample.product);
    await page.waitForLoadState("networkidle");
    await hydrated(heart);
    await heart.tap();
    await stands(page, "sheet");
    await expectClearOfClose(page, "ورود به حساب کاربری لازم است", sheets["sign-in"].close);
  });

  // The message is measured before the sheet is there, and keeps that height.
  test("a message that came on the page leaves the close button of the sign-in sheet free", async ({ page }) => {
    const { before, close, open: opener } = sheets["sign-in"];
    const add = page.getByRole("main").getByRole("button", { name: "افزودن به سبد خرید" }).filter({ visible: true }).first();

    await page.goto(sample.product);
    await page.waitForLoadState("networkidle");
    await hydrated(add);
    await add.tap();
    await expect(page.locator('[data-slot="toast"][data-frontmost="true"]')).toContainText("به سبد خرید اضافه شد");
    await visible(page, before).tap();
    await visible(page, opener).tap();
    await stands(page, "sheet");
    await expectClearOfClose(page, "به سبد خرید اضافه شد", close);
  });

  // The menu reaches the top of the screen: a message in the strip would lie on its close button.
  test("a message leaves the close button of the menu free", async ({ page }) => {
    const { close, open: opener } = sheets.menu;
    const add = page.getByRole("main").getByRole("button", { name: "افزودن به سبد خرید" }).filter({ visible: true }).first();

    await page.goto(sample.product);
    await page.waitForLoadState("networkidle");
    await hydrated(add);
    await add.tap();
    await expect(page.locator('[data-slot="toast"][data-frontmost="true"]')).toContainText("به سبد خرید اضافه شد");
    await visible(page, opener).tap();
    await stands(page, "sheet");
    await expectClearOfClose(page, "به سبد خرید اضافه شد", close);
  });

  // Back does not close this sheet: Next keeps the page that is left, hidden, and the sheet of that page with it.
  test("a sheet of a page that Back has left does not hold the messages", async ({ page }) => {
    const menu = visible(page, sheets.menu.open);
    const fromMenu = async (address: string) => {
      await menu.tap();
      await stands(page, "sheet");
      await visible(page, `[data-slot="sheet-content"] a[href="${address}"]`).tap();
      await page.waitForURL(`**${address}`);
      await page.waitForLoadState("networkidle");
    };

    await signIn(page, "09130000010", "/");
    await hydrated(menu);
    await fromMenu("/profile");
    await page.getByRole("tab", { name: /آدرس/ }).tap();
    await page.getByRole("button", { exact: true, name: "ویرایش" }).filter({ visible: true }).first().tap();
    await stands(page, "sheet");
    await page.goBack();
    await expect(page.locator(panels.sheet)).toBeHidden();
    await expect(page.locator(panels.sheet), "the page that was left keeps its sheet").toHaveCount(1);

    // A message on a page without a sheet: the heart of a product, which the sheet over the shop leads to.
    await fromMenu("/shop");
    await page.locator("main a[href='/shop/round-wall-clock']").first().tap();
    await page.getByRole("link", { name: /مشاهده صفحه کامل/ }).tap();
    await page.waitForURL("**/shop/round-wall-clock");
    await page.waitForLoadState("networkidle");
    const heart = page.getByRole("main").getByRole("button", { name: /علاقه/ }).filter({ visible: true }).first();

    await hydrated(heart);
    await heart.tap();
    const message = page.locator('[data-slot="toast"]').filter({ hasText: "علاقه‌مندی", visible: true });

    await expect(message).toBeVisible();
    await expect.poll(async () => (await message.boundingBox())?.width, { message: "the whole width" }).toBe(phone.viewport.width - 32);
    await expect.poll(async () => (await message.boundingBox())?.y, { message: "below the bar of the site, not in the strip" }).toBeGreaterThan(8);
  });

  test("the sheet of a return gives the focus back to its button", async ({ page }) => {
    await signIn(page, "09130000010", "/profile?tab=orders");
    const opener = page.getByRole("button", { name: "درخواست مرجوعی" }).first();

    // The note about the sign-in lies over the close button of the sheet until it leaves.
    await expect(page.locator('[data-slot="toast"]').filter({ visible: true })).toHaveCount(0, { timeout: 30_000 });
    await hydrated(opener);
    await opener.tap();
    await stands(page, "sheet");
    await page.getByRole("button", { exact: true, name: "بستن فرم مرجوعی" }).tap();
    await expect(page.locator(panels.sheet)).toHaveCount(0);

    await expect(opener).toBeFocused();
  });

  test("a press on a return shows that it waits, says when the order cannot be read, and tries again", async ({ page }) => {
    await signIn(page, "09130000010", "/profile");
    const waiting: ((isDown: boolean) => void)[] = [];
    // The invoice of the card that opens with the tab, so a press meets a reading on its way.
    await page.route(/\/orders\/\d+$/, async (route) => {
      if (await new Promise<boolean>((resolve) => waiting.push(resolve))) await route.abort();
      else await route.continue();
    });
    const opener = page.getByRole("button", { name: "درخواست مرجوعی" }).first();

    await expect(page.locator('[data-slot="toast"]').filter({ visible: true })).toHaveCount(0, { timeout: 30_000 });
    await page.getByRole("tab", { name: "سفارشات انجام شده" }).tap();
    await hydrated(opener);
    await expect.poll(() => waiting.length).toBe(1);
    await opener.tap();
    await expect(opener).toHaveAttribute("data-pending", "true");
    waiting[0]?.(true);
    await expect(page.getByText("سفارش خوانده نشد")).toBeVisible();
    await expect(opener).not.toHaveAttribute("data-pending", "true");

    await opener.tap();
    await expect(opener).toHaveAttribute("data-pending", "true");
    await expect.poll(() => waiting.length).toBe(2);
    waiting[1]?.(false);
    await stands(page, "sheet");
    await expect(page.getByRole("button", { exact: true, name: "بستن فرم مرجوعی" })).toBeVisible();
  });

  test("an invoice waits in its own shape, and a cancelled order leaves the focus on its details", async ({ page }) => {
    await signIn(page, "09130000010", "/profile");
    let answer = () => {};
    const held = new Promise<void>((resolve) => {
      answer = resolve;
    });
    let isCancelled = false;
    // The sample shop has no order of this member to cancel: the answers say it has one, and nothing changes there.
    await page.route(/\/orders\/\d+$/, async (route) => {
      await held;
      const response = await route.fetch();
      const order = await response.json() as Record<string, unknown>;

      await route.fulfill({ json: { ...order, ...(isCancelled ? { availableActions: [], status: "cancelled" } : { availableActions: ["cancel"] }) }, response });
    });
    await page.route(/\/orders\/\d+\/cancel$/, (route) => {
      isCancelled = true;

      return route.fulfill({ headers: { "access-control-allow-credentials": "true", "access-control-allow-origin": new URL(page.url()).origin }, json: {} });
    });

    await expect(page.locator('[data-slot="toast"]').filter({ visible: true })).toHaveCount(0, { timeout: 30_000 });
    await page.getByRole("tab", { name: "سفارشات انجام شده" }).tap();
    const invoice = page.getByRole("status").filter({ hasText: "در حال دریافت فاکتور..." }).first();

    await expect(invoice).toBeVisible();
    // A closed card reads nothing, so nothing of it may look as if it were on its way.
    const closed = page.locator("div.rounded-3xl").filter({ has: page.getByRole("button", { name: "جزئیات سفارش" }) });

    await expect(closed).not.toHaveCount(0);
    // The folded invoice is out of sight and hidden from readers; everything else of the card can be seen.
    await expect(closed.locator('.skeleton:not([aria-hidden="true"] *)')).toHaveCount(0);
    await expect.poll(async () => (await invoice.boundingBox())?.height ?? 0, { message: "the place of the invoice" }).toBeGreaterThanOrEqual(300);
    answer();
    const cancel = page.getByRole("button", { exact: true, name: "لغو سفارش" }).first();

    await cancel.tap();
    await stands(page, "sheet");
    await page.locator("textarea[name=cancel-reason]").fill("پشیمان شدم");
    await page.locator(panels.sheet).getByRole("button", { exact: true, name: "لغو سفارش" }).tap();

    await expect(page.locator(panels.sheet)).toHaveCount(0);
    await expect(cancel).toHaveCount(0);
    await expect(page.getByRole("button", { name: "بستن جزئیات" }).first()).toBeFocused();
  });

  test("a sheet that is closed while it opens goes back from where it is", async ({ page }) => {
    await arrive(page, sheets.menu.from, sheets.menu.open);
    expect(await hasFinger(page), "the test has a finger").toBe(true);
    await record(page, "sheet");
    // Holds the fade a third of the way as soon as it starts, so the close lands in the opening on every machine.
    await page.evaluate(() => {
      document.addEventListener("transitionrun", function hold({ target }) {
        if (!(target instanceof Element) || target.getAttribute("data-slot") !== "sheet-backdrop") return;
        const fade = target.getAnimations()[0];

        if (!fade) return;
        document.removeEventListener("transitionrun", hold);
        fade.pause();
        fade.currentTime = Number(fade.effect?.getComputedTiming().duration) / 3;
        (window as unknown as { __reached: number }).__reached = Number(getComputedStyle(target).opacity);
      });
    });
    await visible(page, sheets.menu.open).click();
    const held = await page.waitForFunction(() => (window as unknown as { __reached?: number }).__reached, undefined, { timeout: 5_000 }).catch(() => {
      throw new Error("no fade of the dim started when the sheet opened");
    });
    const reached = await held.jsonValue() as number;

    // The sheet hears Escape once it has the focus.
    await page.waitForFunction(() => document.activeElement?.closest('[data-slot="sheet-overlay"]'));
    await page.keyboard.press("Escape");
    await page.waitForFunction(() => (window as unknown as Recorder).__frames.at(-1) === null);
    const { fades, frames } = await stopRecording(page);
    const back = fades.at(-1);

    expect(reached, "it was closed while it opened").toBeGreaterThan(0);
    expect(reached, "it was closed while it opened").toBeLessThan(1);
    expect(fades, "the opening and the way back").toHaveLength(2);
    expect(back, "one whole way back").toMatchObject({ easing: easings.sheet, isCut: false });
    expect(back?.opacities, "the way back starts where the opening was").toEqual([expect.closeTo(reached, 2), 0]);
    // The browser shortens a fade that turns around by the part of the way that it had come.
    expect(back?.duration, "the way back takes its time").toBeGreaterThanOrEqual(lengths.outSide * reached - 1);
    for (const frame of present(frames.filter((frame) => frame?.isClosed))) expect(Number(frame.opacity), "no jump on the way back").toBeLessThanOrEqual(reached + 0.01);
  });

  test("a sheet that gives way to another one keeps its dim and its blur", async ({ page }) => {
    await arrive(page, sheets["sign-in"].from, sheets["sign-in"].before);
    expect(await hasFinger(page), "the test has a finger").toBe(true);
    await open(page, "sheet", visible(page, sheets["sign-in"].before));
    const { frames } = await open(page, "sheet", visible(page, sheets["sign-in"].open));

    expect(frames.at(-1)).toMatchObject({ filter: "blur(8px)", opacity: "1" });
  });

  test("with reduced motion the backdrop is there in the first frame", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await arrive(page, sheets.product.from, sheets.product.open);
    expect(await hasFinger(page), "the test has a finger").toBe(true);
    const { frames } = await open(page, "sheet", visible(page, sheets.product.open));

    expect(frames[0]).toMatchObject({ filter: "blur(8px)", opacity: "1" });
  });
});

test.describe("on a computer", () => {
  test.use({ viewport: { height: 900, width: 1280 } });

  test("a dialog on a computer does the same", async ({ page }) => {
    await arrive(page, sheets.product.from, sheets.product.open);
    const opening = await open(page, "modal", visible(page, sheets.product.open));
    const closing = await close(page, "modal", sheets.product.close);

    expectGradual("modal", opening, closing);
  });

  // A dialog stands in the middle: a part that grows inside it would move both of its edges in every frame.
  test("a product that comes late into the dialog takes its height at once", async ({ page }) => {
    await arrive(page, sheets.product.from, sheets.product.open);
    await visible(page, sheets.product.open).click();
    const part = page.getByRole("dialog").locator(".unfold").first();

    await expect(part).toBeVisible();
    expect(await part.evaluate((element) => getComputedStyle(element).transitionProperty)).toBe("opacity, translate");
  });
});
