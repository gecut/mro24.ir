import { expect, type Locator, type Page, test } from "@playwright/test";

import { warmedUp } from "../scripts/rig/stack.mjs";
import { fillSignIn, phone } from "./_storefront";

/** One animation frame of a backdrop; `null` when it is not in the page. */
type Frame = { filter: string; isClosed: boolean; opacity: string } | null;
/** One CSS fade of that backdrop: its length, and whether the backdrop left the page while a visible part was still to come. */
type Fade = { duration: number; isCut: boolean };
type Recording = { fades: Fade[]; frames: Frame[] };
type Recorder = Window & { __fades: { duration: number; isCut: Promise<boolean> }[]; __frames: Frame[]; __recording?: object };
type Kind = "modal" | "sheet";

const panels = { modal: '[data-slot="modal-dialog"]', sheet: '[data-slot="sheet-content"]' };

const sheets = {
  product: { close: "بستن مشخصات محصول", from: "/shop", open: "main a[href='/shop/round-wall-clock']" },
  menu: { close: "بستن منو", from: "/", open: 'button[aria-label="باز کردن منو"]', out: "--overlay-out-side" },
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

          if (seen.has(animation) || !effect.getKeyframes().some((keyframe) => "opacity" in keyframe)) continue;
          seen.add(animation);
          const duration = Number(effect.getComputedTiming().duration);
          let start = Number.POSITIVE_INFINITY;

          void animation.ready.then(() => {
            start = Number(animation.startTime);
          });
          // A fade rejects when its backdrop leaves before the end. In the last tenth the ease-out has under 2 % of dim left,
          // and the side sheet leaves there; a fade that is left earlier is seen to jump.
          recorder.__fades.push({ duration, isCut: animation.finished.then(() => false, () => performance.now() - start < 0.9 * duration) });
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
    const fades = await Promise.all(recorder.__fades.map(async ({ duration, isCut }) => ({ duration, isCut: await isCut })));

    return { fades, frames: recorder.__frames };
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

/** Presses the close button and records until the backdrop has left the page. */
async function close(page: Page, kind: Kind, name: string) {
  await record(page, kind, true);
  await page.getByRole("button", { exact: true, name }).click();
  await page.waitForFunction(() => (window as unknown as Recorder).__frames.at(-1) === null);

  return stopRecording(page);
}

const present = (frames: Frame[]) => frames.filter((frame) => frame !== null);

/** A length of the style sheet, as `--overlay-in`, in milliseconds. */
const milliseconds = (page: Page, property: string) => page.evaluate((property) => {
  const value = getComputedStyle(document.documentElement).getPropertyValue(property).trim();

  return Number.parseFloat(value) * (value.endsWith("ms") ? 1 : 1_000);
}, property);

/**
 * The dim comes and goes by a fade of the length that the style sheet gives it, and a frame shows it part of the way. The
 * frames are not counted: their number says how fast the machine is, not how the dim moves.
 */
async function expectGradual(page: Page, opening: Recording, closing: Recording, out = "--overlay-out") {
  const frames = present([...opening.frames, ...closing.frames]);

  expect([...new Set(frames.map((frame) => frame.filter))], "the blur never switches").toEqual(["blur(8px)"]);
  for (const [way, recording, property] of [["comes", opening, "--overlay-in"], ["goes", closing, out]] as const) {
    const duration = await milliseconds(page, property);

    expect(duration, property).toBeGreaterThan(0);
    expect(recording.fades, `the dim ${way} by one whole fade`).toEqual([{ duration, isCut: false }]);
    expect(present(recording.frames).map((frame) => Number(frame.opacity)).filter((opacity) => opacity > 0 && opacity < 1), `the dim ${way} gradually`).not.toEqual([]);
  }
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

      await expectGradual(page, opening, closing, "out" in sheet ? sheet.out : undefined);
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
    const { frames } = await stopRecording(page);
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

    await expectGradual(page, opening, closing);
  });
});
