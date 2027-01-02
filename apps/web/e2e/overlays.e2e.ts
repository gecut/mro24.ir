import { expect, type Locator, type Page, test } from "@playwright/test";

import { rigSecrets } from "../scripts/rig/config.mjs";
import { warmedUp } from "../scripts/rig/stack.mjs";
import { phone } from "./_storefront";

/** One animation frame of a backdrop; `null` when it is not in the page. */
type Frame = { filter: string; isClosed: boolean; opacity: string } | null;
type Recorder = Window & { __frames: Frame[]; __recording?: object };
type Kind = "modal" | "sheet";

const panels = { modal: '[data-slot="modal-dialog"]', sheet: '[data-slot="sheet-content"]' };

const sheets = {
  product: { close: "بستن مشخصات محصول", from: "/shop", open: "main a[href='/shop/round-wall-clock']" },
  menu: { close: "بستن منو", from: "/", open: 'button[aria-label="باز کردن منو"]' },
  filters: { close: "بستن فیلترها", from: "/shop", open: '[data-focus-key="filters"]' },
  "sign-in": { before: 'button[aria-label="باز کردن منو"]', close: "بستن پنجره ورود", from: "/", open: '[data-slot="sheet-content"] a:has-text("ورود / ثبت‌نام")' },
};

const visible = (page: Page, selector: string) => page.locator(selector).filter({ visible: true }).first();

/** Opens the page and waits until React took over the control that opens the overlay. */
async function arrive(page: Page, address: string, opener: string) {
  await page.goto(address);
  await page.waitForLoadState("networkidle");
  await expect.poll(() => visible(page, opener).evaluate((element) => Object.keys(element).some((key) => key.startsWith("__reactProps")))).toBe(true);
}

/** Records, frame by frame, the backdrop that the next press brings, or with `isClosing` the one that it takes away. */
async function record(page: Page, kind: Kind, isClosing = false) {
  await page.evaluate(({ isClosing, selector }) => {
    const recorder = window as unknown as Recorder;
    const old = new Set(document.querySelectorAll(selector));
    let backdrop = isClosing ? [...old].at(-1) : undefined;

    // The loop of an earlier recording still has one frame to come: it must not go on into this one.
    const recording = {};

    recorder.__frames = [];
    recorder.__recording = recording;
    const look = () => {
      if (recorder.__recording !== recording) return;
      backdrop ??= [...document.querySelectorAll(selector)].find((element) => !old.has(element));
      if (backdrop?.isConnected) {
        const style = getComputedStyle(backdrop);
        const isClosed = backdrop.closest("[data-closed], [data-exiting]") !== null;

        recorder.__frames.push({ filter: style.backdropFilter, isClosed, opacity: style.opacity });
      } else if (backdrop) recorder.__frames.push(null);
      requestAnimationFrame(look);
    };

    look();
  }, { isClosing, selector: `[data-slot="${kind}-backdrop"]` });
}

function stopRecording(page: Page): Promise<Frame[]> {
  return page.evaluate(() => {
    const recorder = window as unknown as Recorder;

    delete recorder.__recording;

    return recorder.__frames;
  });
}

/** Waits until the newest panel keeps its place for five frames. */
async function stands(page: Page, kind: Kind) {
  await page.evaluate((selector) => new Promise<void>((resolve) => {
    let at = "";
    let still = 0;
    const look = () => {
      const box = [...document.querySelectorAll(selector)].at(-1)?.getBoundingClientRect();
      const place = box ? `${Math.round(box.left)},${Math.round(box.top)}` : "";

      still = place !== "" && place === at ? still + 1 : 0;
      at = place;
      if (still === 5) resolve();
      else requestAnimationFrame(look);
    };

    requestAnimationFrame(look);
  }), panels[kind]);
}

/** Presses the opener and records until 400 ms after the overlay stands. */
async function open(page: Page, kind: Kind, opener: Locator) {
  await record(page, kind);
  await opener.click();
  await page.waitForFunction(() => (window as unknown as Recorder).__frames.length > 0);
  await stands(page, kind);
  await page.waitForTimeout(400);

  return stopRecording(page);
}

/** Presses the close button and records until long after the movement. */
async function close(page: Page, kind: Kind, name: string) {
  await record(page, kind, true);
  await page.getByRole("button", { exact: true, name }).click();
  await page.waitForTimeout(800);

  return stopRecording(page);
}

const present = (frames: Frame[]) => frames.filter((frame) => frame !== null);
const opacities = (frames: Frame[]) => new Set(present(frames).map((frame) => frame.opacity));

function expectGradual(opening: Frame[], closing: Frame[]) {
  const frames = present([...opening, ...closing]);

  expect([...new Set(frames.map((frame) => frame.filter))], "the blur never switches").toEqual(["blur(8px)"]);
  expect(opacities(opening).size, "the dim comes gradually").toBeGreaterThan(4);
  expect(opening.at(-1)?.opacity).toBe("1");
  expect(opacities(closing).size, "the dim goes gradually").toBeGreaterThan(4);
  expect(closing.at(-1)?.opacity ?? "0").toBe("0");
}

/** Puts a finger down on the control, asks meanwhile, and lifts it: a tap in two halves. */
async function hold(page: Page, control: Locator, meanwhile: () => Promise<void>) {
  await control.scrollIntoViewIfNeeded();
  const box = await control.boundingBox();

  if (!box) throw new Error("the control is not on the screen");
  const finger = await page.context().newCDPSession(page);

  await finger.send("Input.dispatchTouchEvent", { touchPoints: [{ x: box.x + box.width / 2, y: box.y + box.height / 2 }], type: "touchStart" });
  await meanwhile();
  await finger.send("Input.dispatchTouchEvent", { touchPoints: [], type: "touchEnd" });
}

/** Signs in as a member of the sample shop and stays on `address`. */
async function signIn(page: Page, phone: string, address: string) {
  await page.goto(`/auth?return=${encodeURIComponent(address)}`);
  await page.waitForLoadState("networkidle");
  await page.getByRole("textbox", { name: "شماره موبایل" }).last().fill(phone);
  await page.getByRole("button", { name: "ورود با رمز عبور" }).click();
  await page.getByRole("textbox", { name: "رمز عبور" }).fill(rigSecrets().seedPassword as string);
  await page.getByRole("button", { exact: true, name: "ورود" }).click();
  await page.waitForURL(`**${address}`);
  await page.waitForLoadState("networkidle");
}

const hasFinger = (page: Page) => page.evaluate(() => window.matchMedia("(hover: none) and (pointer: coarse)").matches);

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

      expectGradual(opening, closing);
      expect(Number(present(closing).at(-1)?.opacity), "the dim is gone when the sheet leaves").toBeLessThan(0.05);
    });
  }

  // The filter sheet is not here: its code comes with the page.
  for (const name of ["product", "menu", "sign-in"] as const) {
    test(`a finger that is still down already fetches the code of a sheet: ${name}`, async ({ page }) => {
      const sheet = sheets[name];
      const before = "before" in sheet ? sheet.before : undefined;
      const asked: string[] = [];

      // The browser never gets its quiet moment, so no part comes ahead of a press.
      await page.addInitScript(() => {
        window.requestIdleCallback = () => 0;
      });
      await arrive(page, sheet.from, before ?? sheet.open);
      if (before) await open(page, "sheet", visible(page, before));
      await page.waitForLoadState("networkidle");
      page.on("request", (request) => {
        if (request.resourceType() === "script") asked.push(request.url());
      });

      await hold(page, visible(page, sheet.open), async () => {
        await expect.poll(() => asked.length, { timeout: 2_000 }).toBeGreaterThan(0);
        await page.waitForTimeout(1_000);
        // From here no script arrives: the sheet opens with what came while the finger was down.
        await page.route("**/*.js", (route) => route.abort());
      });

      await expect(page.getByRole("button", { exact: true, name: sheet.close })).toBeVisible();
    });
  }

  test("the sheet of a return gives the focus back to its button", async ({ page }) => {
    await signIn(page, "09130000010", "/profile?tab=orders");
    const opener = page.getByRole("button", { name: "درخواست مرجوعی" }).first();

    await opener.tap();
    await stands(page, "sheet");
    await page.getByRole("button", { exact: true, name: "بستن فرم مرجوعی" }).tap();
    await expect(page.locator(panels.sheet)).toHaveCount(0);

    await expect(opener).toBeFocused();
  });

  test("a sheet that is closed while it opens goes back from where it is", async ({ page }) => {
    await arrive(page, sheets.menu.from, sheets.menu.open);
    expect(await hasFinger(page), "the test has a finger").toBe(true);
    await record(page, "sheet");
    await visible(page, sheets.menu.open).click();
    await page.waitForFunction(() => (window as unknown as Recorder).__frames.length > 0);
    await page.waitForTimeout(100);
    await page.keyboard.press("Escape");
    await page.waitForTimeout(800);
    const frames = await stopRecording(page);
    const from = frames.findIndex((frame) => frame === null || frame.isClosed);
    const back = present(frames.slice(from)).map((frame) => Number(frame.opacity));
    const reached = Number(frames[from - 1]?.opacity);

    expect(from, "the sheet closed").toBeGreaterThan(0);
    expect(reached, "it was closed while it opened").toBeLessThan(1);
    expect(back.length, "frames of the way back").toBeGreaterThan(1);
    back.forEach((opacity, index) => expect(opacity, `frame ${index} of the way back`).toBeLessThanOrEqual(back[index - 1] ?? reached));
    expect(frames.at(-1)?.opacity ?? "0").toBe("0");
  });

  test("a sheet that gives way to another one keeps its dim and its blur", async ({ page }) => {
    await arrive(page, sheets["sign-in"].from, sheets["sign-in"].before);
    expect(await hasFinger(page), "the test has a finger").toBe(true);
    await open(page, "sheet", visible(page, sheets["sign-in"].before));
    const frames = await open(page, "sheet", visible(page, sheets["sign-in"].open));

    expect(frames.at(-1)).toMatchObject({ filter: "blur(8px)", opacity: "1" });
  });

  test("with reduced motion the backdrop is there in the first frame", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await arrive(page, sheets.product.from, sheets.product.open);
    expect(await hasFinger(page), "the test has a finger").toBe(true);
    const frames = await open(page, "sheet", visible(page, sheets.product.open));

    expect(frames[0]).toMatchObject({ filter: "blur(8px)", opacity: "1" });
  });
});

test.describe("on a computer", () => {
  test.use({ viewport: { height: 900, width: 1280 } });

  test("a dialog on a computer does the same", async ({ page }) => {
    await arrive(page, sheets.product.from, sheets.product.open);
    const opening = await open(page, "modal", visible(page, sheets.product.open));
    const closing = await close(page, "modal", sheets.product.close);

    expectGradual(opening, closing);
  });
});
