/**
 * The part `feel` of `measure.mjs`: how each route of the shop feels, for a guest and a member, on a phone and a desktop
 * with a processor four times slower and 150 ms of latency. For each run it writes the layout shift of the load and of
 * each press, tasks over 50 ms, the time from a press to the first change on the screen, every skeleton against the
 * content that replaced it, and one contact sheet with a picture of every 100 ms of the load.
 *
 * It only reads the running rig (no deploy), so several groups run side by side, each with its own `--out`:
 * `--routes=home,listing --people=guest,member --sizes=390,1280 --out=name`. It writes .rig/results/<out>.json, the
 * table of the worst as .rig/results/<out>.txt and the sheets into .rig/results/<out>/; without `--out` the name comes
 * from the flags, as `feel-cart-member-390`. Numbers of groups that run at
 * the same time share the processor, so compare them only with runs of the same load.
 */
import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { setTimeout as sleep } from "node:timers/promises";

import { publicApiUrl, publicOrigin, rigSecrets } from "./config.mjs";

const routes = {
  home: "/",
  magazine: "/blogs",
  article: "/blogs/care-for-ceramics",
  listing: "/shop",
  "listing-page": "/shop/page/2",
  category: "/shop/c/clothing",
  results: "/shop/results?min=100000&sort=price-asc",
  "product-short": "/shop/usb-charging-cable",
  "product-long": "/shop/desk-pencil-set",
  cart: "/cart",
  checkout: "/checkout",
  payment: "/payment/result?orderId=30&outcome=failed",
  profile: "/profile",
  auth: "/auth",
  contact: "/contact",
  terms: "/terms",
  privacy: "/privacy",
  preview: "/preview/home",
  "not-found": "/no-such-page",
};

const sizes = {
  390: { cell: 117, columns: 10, context: { deviceScaleFactor: 2, hasTouch: true, isMobile: true, viewport: { height: 844, width: 390 } } },
  1280: { cell: 256, columns: 6, context: { viewport: { height: 800, width: 1280 } } },
};

/** A member of the sample shop with a cart, wishes and orders. */
const memberMobile = "09130000001";
/** No press that buys, signs out, deletes, sends or writes. */
const forbidden = "افزودن|اضافه|خرید$|تکمیل خرید|پرداخت|ثبت سفارش|ثبت نظر|ثبت‌نام و|خروج|حذف|پاک|لغو سفارش|ارسال|ذخیره|علاقه|افزایش|کاهش|زیاد کردن|کم کردن|مرجوع|تأیید|خبر بده|خبرم|ستاره|رفتن به محتوای اصلی";
const limits = { presses: 12, loadMs: 6000, pressMs: 500, arriveMs: 4000, quietMs: 1200, runMs: 90_000 };
const budgets = { shift: 0.1, task: 50, change: 100, skeleton: 100 };

/** Runs in the page before any script: collects what the browser reports, and watches the skeletons. */
function observe() {
  const feel = { shifts: [], tasks: [], frames: [], skeletons: [], press: null };
  const name = (node) => {
    if (!node || node.nodeType !== 1) return node?.parentElement ? name(node.parentElement) : "?";
    const classes = [...node.classList].slice(0, 3).join(".");
    const text = (node.getAttribute("aria-label") || node.textContent || "").trim().replace(/\s+/gu, " ").slice(0, 30);

    return `${node.tagName.toLowerCase()}${node.id ? `#${node.id}` : ""}${classes ? `.${classes}` : ""}${text ? ` «${text}»` : ""}`;
  };
  // Inside a sheet the place is counted from the sheet, which moves while its skeleton stands.
  const box = (rect, node) => {
    const sheet = node?.closest?.('[role="dialog"]')?.getBoundingClientRect();

    return { height: Math.round(rect.height), left: Math.round(rect.left - (sheet?.left ?? 0)), top: Math.round(rect.top + (sheet ? -sheet.top : scrollY)), width: Math.round(rect.width) };
  };
  const report = (type, take, options = {}) => {
    try {
      new PerformanceObserver((list) => list.getEntries().forEach(take)).observe({ buffered: true, type, ...options });
    } catch { /* this browser does not report it */ }
  };

  window.__feel = feel;
  report("layout-shift", (entry) => feel.shifts.push({
    at: entry.startTime,
    recent: entry.hadRecentInput,
    value: entry.value,
    moved: (entry.sources ?? []).map(({ node, previousRect: from, currentRect: to }) => `${name(node)} ${Math.round(from.x)},${Math.round(from.y)} ${Math.round(from.height)}h -> ${Math.round(to.x)},${Math.round(to.y)} ${Math.round(to.height)}h`),
  }));
  report("longtask", (entry) => feel.tasks.push({ at: entry.startTime, ms: entry.duration }));
  report("long-animation-frame", (entry) => feel.frames.push({
    at: entry.startTime,
    ms: entry.duration,
    by: entry.scripts.map((script) => `${script.invoker} ${script.sourceURL.split("/").at(-1)} ${Math.round(script.duration)} ms`),
  }));
  addEventListener("pointerdown", (event) => {
    if (feel.press) return;
    feel.press = { at: event.timeStamp, epoch: performance.timeOrigin + event.timeStamp };
  }, { capture: true });

  const known = new Map();
  const busy = '[role="status"][aria-busy="true"], .skeleton';
  const isDrawn = (node) => node.checkVisibility() && node.getBoundingClientRect().height > 0;
  const around = (nodes) => {
    const rects = nodes.map((node) => node.getBoundingClientRect());
    const top = Math.min(...rects.map((rect) => rect.top));
    const left = Math.min(...rects.map((rect) => rect.left));

    return { top, left, height: Math.max(...rects.map((rect) => rect.bottom)) - top, width: Math.max(...rects.map((rect) => rect.right)) - left };
  };
  /** The nodes and what holds them, each with its neighbours: a replaced parent takes the nearer marks with it. */
  const chainOf = (nodes) => {
    const chain = [];

    for (let own = nodes; own[0].parentElement && chain.length < 10; own = [own[0].parentElement]) {
      const parent = own[0].parentElement;

      // What is drawn beside them now is not what replaces them later.
      chain.push({ nodes: own, parent, beside: new Set([...parent.children].filter((child) => !own.includes(child) && isDrawn(child))) });
    }

    return chain;
  };
  // A node that left has an empty box, and one that became content a wider one.
  const isStanding = (element) => element.isConnected && element.checkVisibility() && element.matches(busy);
  const look = () => {
    // A box that says it loads is one skeleton; the bones outside one are one for each parent.
    const groups = new Map();

    for (const element of document.querySelectorAll(busy)) {
      // The bones inside a box belong to it.
      if (element.parentElement?.closest('[role="status"][aria-busy="true"]') || !element.checkVisibility()) continue;
      const key = element.matches('[role="status"][aria-busy="true"]') ? element : element.parentElement;

      groups.set(key, [...(groups.get(key) ?? []), element]);
    }
    for (const [key, elements] of groups) {
      if (around(elements).height < 40) continue;
      let entry = known.get(key);

      if (!entry || entry.until !== undefined) {
        const name_ = elements[0].getAttribute("aria-label") || name(elements[0]);

        entry = { elements, name: elements.length > 1 ? `${elements.length} bones, ${name_}` : name_, from: performance.now(), chain: chainOf(elements) };
        known.set(key, entry);
        feel.skeletons.push(entry);
      } else if (!entry.isFrozen && elements.some((element) => !entry.elements.includes(element))) {
        entry.elements = [...new Set([...entry.elements, ...elements])];
        entry.chain = chainOf(entry.elements.filter((element) => element.parentElement === key || element === key));
      }
      // The first bone that goes freezes the box of all of them.
      entry.isFrozen ||= !entry.elements.every(isStanding);
      if (!entry.isFrozen) for (const level of entry.chain) level.box = box(around(level.nodes), level.nodes[0]);
    }
    for (const entry of known.values()) {
      // React may keep an element and make it the content.
      if (entry.until === undefined && !entry.elements.some(isStanding)) entry.until = performance.now();
    }
    requestAnimationFrame(look);
  };

  requestAnimationFrame(look);
  const contentOf = ({ elements, chain }) => {
    if (elements.every((element) => element.isConnected && element.checkVisibility() && !element.matches(busy))) return { level: chain[0], nodes: elements };
    const level = chain.find(({ parent }) => parent.isConnected && isDrawn(parent));

    if (!level) return { why: "nothing that held it is left" };
    const { parent, beside } = level;
    const nodes = [...parent.children].filter((node) => !level.nodes.includes(node) && !elements.includes(node) && !beside.has(node) && isDrawn(node));

    return nodes.length > 0 ? { level, nodes } : { why: `nothing stands in its place in ${name(parent)}` };
  };
  /** The place of what stands now where each skeleton, or what held it and left with it, stood. */
  feel.replaced = () => feel.skeletons.map((entry) => {
    const { from, until, chain } = entry;
    let skeleton = chain[0].box;
    let content = null;
    let why = null;

    if (until !== undefined) {
      const found = contentOf(entry);

      why = found.why ?? null;
      if (found.nodes) {
        skeleton = found.level.box;
        content = { ...box(around(found.nodes), found.level.parent), element: name(found.nodes[0]) };
      }
    }

    return { name: entry.name, shownAt: Math.round(from), shownMs: until === undefined ? null : Math.round(until - from), skeleton, content, why };
  });

  /**
   * Called before a press: the first change of the DOM that belongs to it, for a page that paints by itself. It belongs
   * to it when it is in or of the control or the region it controls, in a dialog that was not there, or an expanded state.
   */
  feel.watch = (control) => {
    const opened = '[role="dialog"], [role="menu"], [role="listbox"]';
    const old = new Set(document.querySelectorAll(opened));
    const regions = [control, ...(control.getAttribute("aria-controls")?.split(" ").map((id) => document.getElementById(id)) ?? [])].filter(Boolean);
    const isNew = (node) => {
      const dialog = node.closest?.(opened) ?? node.querySelector?.(opened);

      return Boolean(dialog) && !old.has(dialog);
    };

    feel.own = null;
    feel.observer?.disconnect();
    feel.observer = new MutationObserver((records) => {
      const isOwn = records.some(({ type, target, attributeName, addedNodes }) => {
        const node = target.nodeType === 1 ? target : target.parentElement;

        // The marks of the press itself (`data-pressed`, `data-focus…`, `data-hover…`) are not yet anything to see.
        if (!node || !feel.press || (type === "attributes" && !/^(?:aria-.+|open|hidden|class|style)$/u.test(attributeName))) return false;

        return regions.some((region) => region.contains(node)) || attributeName === "aria-expanded" || isNew(node)
          || (type === "childList" && [...addedNodes].some((added) => added.nodeType === 1 && isNew(added)));
      });

      if (!isOwn) return;
      feel.observer.disconnect();
      requestAnimationFrame(() => (feel.own = performance.now()));
    });
    feel.observer.observe(document, { attributes: true, characterData: true, childList: true, subtree: true });
  };
}

/** Runs in the page: marks the controls that may be pressed and names each, the same way after every reload. */
function findControls({ forbidden: pattern, most }) {
  const no = new RegExp(pattern, "u");
  const seen = new Map();
  const found = [];
  const selector = 'button, summary, [role="button"], [role="tab"], [aria-haspopup], [aria-expanded], a[href^="#"], a[href^="/shop/"]';

  for (const element of document.querySelectorAll(selector)) {
    const rect = element.getBoundingClientRect();
    const href = element.getAttribute("href") ?? "";

    if (rect.width < 8 || rect.height < 8 || !element.checkVisibility({ checkVisibilityCSS: true, checkOpacity: true })) continue;
    if (element.disabled || element.getAttribute("aria-disabled") === "true" || element.closest("[inert], nextjs-portal")) continue;
    // Links to a listing change the page; a link to a product opens its sheet.
    if (element.tagName === "A" && /^\/shop\/(?:c|page|results)(?:[/?]|$)/u.test(href)) continue;
    if (element.type === "submit" && element.closest("form")) continue;
    // A press on what is chosen already has nothing to show.
    if (element.matches('[aria-selected="true"], [aria-pressed="true"], [aria-checked="true"], [aria-current]:not([aria-current="false"]), :checked')) continue;
    const label = (element.getAttribute("aria-label") || element.innerText || element.title || element.querySelector("img")?.alt || element.getAttribute("data-slot") || element.tagName).trim().replace(/\s+/gu, " ").slice(0, 50);

    if (no.test(label)) continue;
    // One of each kind: twenty cards of one shelf feel alike.
    const kind = `${element.tagName}|${element.getAttribute("data-slot") ?? ""}|${element.className}|${label.replace(/[\d۰-۹]+/gu, "#").slice(0, 12)}`;
    const group = `${element.tagName}|${element.className}`;
    const same = [...seen.keys()].filter((key) => seen.get(key) === group).length;

    if (seen.has(kind) || same >= 2) continue;
    seen.set(kind, group);
    element.dataset.feel = String(found.length);
    found.push({ id: found.length, label, kind, weight: element.matches('[aria-haspopup], [aria-expanded], [role="tab"], summary') ? 0 : element.tagName === "BUTTON" ? 1 : 2 });
  }

  return found.sort((a, b) => a.weight - b.weight || a.id - b.id).slice(0, most);
}

const round = (value, digits = 0) => (value === null || value === undefined ? null : Number(value.toFixed(digits)));

async function signIn(browser) {
  const context = await browser.newContext({ ignoreHTTPSErrors: true, locale: "fa-IR" });
  const page = await context.newPage();

  page.setDefaultTimeout(30_000);
  await page.goto(`${publicOrigin}/auth`, { waitUntil: "networkidle" });
  const byPassword = page.getByRole("button", { name: "ورود با رمز عبور" });

  await page.waitForFunction(() => [...document.querySelectorAll("button")].some((button) => Object.keys(button).some((key) => key.startsWith("__reactProps"))));
  await page.getByRole("textbox", { name: "شماره موبایل" }).last().fill(memberMobile);
  await byPassword.click();
  await page.getByRole("textbox", { name: "رمز عبور" }).fill(rigSecrets().seedPassword);
  await Promise.all([
    page.waitForURL((url) => url.pathname !== "/auth"),
    page.getByRole("button", { exact: true, name: "ورود" }).click(),
  ]);
  await page.waitForLoadState("networkidle");
  const state = await context.storageState();

  await context.close();

  return state;
}

/** The processor and the line of the measurement, or neither, to get back to a state quickly. */
async function slow(devtools, isSlow) {
  await devtools.send("Network.emulateNetworkConditions", { downloadThroughput: -1, latency: isSlow ? 150 : 0, offline: false, uploadThroughput: -1 });
  await devtools.send("Emulation.setCPUThrottlingRate", { rate: isSlow ? 4 : 1 });
}

/** A browser context of one person and size, with the slowed processor and the screen recorded. */
async function open(browser, size, storageState) {
  const context = await browser.newContext({ ...sizes[size].context, ignoreHTTPSErrors: true, locale: "fa-IR", storageState });

  await context.addInitScript(observe);
  const page = await context.newPage();

  page.setDefaultTimeout(8_000);
  const devtools = await context.newCDPSession(page);
  const screen = [];
  const recording = { keep: true };

  await devtools.send("Network.enable");
  await slow(devtools, true);
  devtools.on("Page.screencastFrame", ({ data, metadata, sessionId }) => {
    screen.push({ at: metadata.timestamp * 1000, data: recording.keep ? data : null });
    devtools.send("Page.screencastFrameAck", { sessionId }).catch(() => {});
  });
  await devtools.send("Page.startScreencast", { format: "jpeg", maxHeight: 844, maxWidth: 640, quality: 60 });

  return { context, devtools, page, recording, screen, views: new Map() };
}

const settle = (page, ms = 4000) => page.waitForLoadState("networkidle", { timeout: ms }).catch(() => {});

/** Waits for the content of every skeleton: a slowed processor draws it well after the network is quiet. */
async function arrive(page, ms) {
  await settle(page, ms);
  await page.waitForFunction(() => ![...document.querySelectorAll('[role="status"][aria-busy="true"]')].some((element) => element.checkVisibility()), undefined, { timeout: ms }).catch(() => {});
  await settle(page, ms);
}

/** After a press, as `arrive` after the load: no request on its way and no skeleton, at most `limits.arriveMs`. */
async function pressArrived(page, requests, until) {
  while (Date.now() < until) {
    const isBusy = requests.open.size > 0 || Date.now() - requests.endedAt < 300
      || await page.evaluate(() => [...document.querySelectorAll('[role="status"][aria-busy="true"]')].some((element) => element.checkVisibility())).catch(() => false);

    if (!isBusy) return;
    await sleep(100);
  }
}

/** The page anew for the next press: loaded and taken over by React. */
async function reload({ devtools, page }, url) {
  await slow(devtools, false);
  await page.goto(`${publicOrigin}${url}`, { timeout: 30_000, waitUntil: "load" });
  await page.waitForFunction(() => [...document.querySelectorAll("main button, header button")].some((button) => Object.keys(button).some((key) => key.startsWith("__reactProps"))), undefined, { timeout: 5_000 }).catch(() => {});
  await arrive(page, 1_500);
  await slow(devtools, true);
}

/** One picture for every 100 ms of the load, on one sheet. */
async function contactSheet(browser, size, frames, origin, end, file, title) {
  const { cell, columns, context: { viewport } } = sizes[size];
  const height = Math.round(cell * viewport.height / viewport.width);
  const pictures = [];
  let lastChange = 0;

  for (let ms = 0; ms <= end; ms += 100) {
    const frame = frames.findLast((found) => found.at <= origin + ms && found.data);

    if (frame !== pictures.at(-1)?.frame) lastChange = pictures.length;
    pictures.push({ frame, ms });
  }
  pictures.length = Math.min(pictures.length, lastChange + 3);
  const page = await browser.newPage({ viewport: { height: 400, width: columns * (cell + 6) + 6 } });

  await page.setContent(`<body style="margin:0;padding:3px;background:#444;color:#fff;font:12px sans-serif;display:flex;flex-wrap:wrap">
<div style="width:100%;padding:2px 3px">${title}</div>${pictures.map(({ frame, ms }) => `<figure style="margin:3px;width:${cell}px">
<div style="width:${cell}px;height:${height}px;background:#fff">${frame ? `<img style="width:${cell}px;height:${height}px;object-fit:contain;object-position:top" src="data:image/jpeg;base64,${frame.data}">` : ""}</div>
<figcaption style="text-align:center">${ms} ms</figcaption></figure>`).join("")}</body>`);
  await page.screenshot({ fullPage: true, path: file, quality: 70, type: "jpeg" });
  await page.close();
}

const between = (list, from, to) => list.filter(({ at }) => at >= from && at < to);

/** Long tasks with the scripts of the animation frame they stand in, where the browser names them. */
const tasksOf = (feel, from, to) => between(feel.tasks, from, to).map(({ at, ms }) => ({
  at: round(at - from),
  ms: round(ms),
  by: feel.frames.find((frame) => at >= frame.at - 1 && at <= frame.at + frame.ms)?.by.join("; ") || null,
}));

const shiftsOf = (shifts) => ({
  value: round(shifts.reduce((total, { value }) => total + value, 0), 4),
  moved: shifts.toSorted((a, b) => b.value - a.value).flatMap(({ at, value, moved }) => moved.slice(0, 2).map((element) => `${round(value, 3)} at ${round(at)} ms: ${element}`)).slice(0, 6),
});

// Not `aria-selected`: a carousel that turns by itself changes it.
const snapshot = (page) => page.evaluate(() => ({
  dialogs: [...document.querySelectorAll('[role="dialog"], [role="menu"], [role="listbox"]')].filter((element) => element.checkVisibility()).length,
  states: [...document.querySelectorAll("[aria-expanded], [aria-pressed], details")].map((element) => `${element.ariaExpanded}${element.ariaPressed}${element.open}`).join(),
  url: location.href,
}));

const isSame = (a, b) => a.dialogs === b.dialogs && a.states === b.states && a.url === b.url;

/** Whether the view paints without a press: watched once for each place of the page, a countdown ticks every second. */
async function paintsByItself({ page, screen, views }) {
  const place = await page.evaluate(() => `${location.href} ${Math.round(scrollY / (innerHeight / 2))}`);
  // Painting right now needs no watching.
  const isMoving = screen.filter(({ at }) => at >= Date.now() - 150).length > 2;

  if (!isMoving && !views.has(place)) {
    const since = Date.now();

    await sleep(limits.quietMs);
    views.set(place, screen.some(({ at }) => at >= since));
  }

  return isMoving || views.get(place);
}

/** Presses one control and reads what follows, until what it loads has arrived. */
async function press(run, control, size) {
  const { page, screen } = run;
  const target = page.locator(`[data-feel="${control.id}"]`);

  await target.evaluate((element) => element.scrollIntoView({ behavior: "instant", block: "center" }));
  // The pointer stands over it first, so the answer to the press is not the answer to the hover.
  if (size !== "390") await target.hover({ timeout: 2_000 });
  // Long enough for the scroll and the hover to end.
  await sleep(300);
  const isPainting = await paintsByItself(run);
  const requests = { open: new Set(), endedAt: 0 };
  const start = (request) => requests.open.add(request);
  const end = (request) => {
    requests.open.delete(request);
    requests.endedAt = Date.now();
  };

  await target.evaluate((element) => {
    window.__feel.press = null;
    window.__feel.watch(element);
  });
  page.on("request", start).on("requestfinished", end).on("requestfailed", end);
  try {
    await (size === "390" ? target.tap({ timeout: 2_000 }) : target.click({ timeout: 2_000 }));
    const until = Date.now() + limits.arriveMs;

    await sleep(limits.pressMs);
    await pressArrived(page, requests, until);
  } finally {
    page.off("request", start).off("requestfinished", end).off("requestfailed", end);
  }
  const feel = await page.evaluate(() => ({ ...window.__feel, now: performance.now(), skeletons: window.__feel.replaced(), observer: undefined, replaced: undefined, watch: undefined })).catch(() => null);

  // A press that loaded a new document left nothing behind to read.
  if (!feel?.press) return { press: control.label, left: page.url().replace(publicOrigin, "") };
  const { at, epoch } = feel.press;
  const waitedMs = feel.now - at;
  const painted = screen.find((frame) => frame.at > epoch && frame.at <= epoch + waitedMs);
  const change = isPainting ? feel.own : null;

  return {
    press: control.label,
    waitedMs: round(waitedMs),
    // A page that paints by itself (a carousel, a countdown) gives no honest time from the screen, only from its own DOM.
    changeMs: isPainting ? null : round(painted ? painted.at - epoch : null),
    domMs: round(change === null || change === undefined ? null : change - at),
    paintsByItself: isPainting,
    shift: shiftsOf(between(feel.shifts, at, feel.now)),
    tasks: tasksOf(feel, at, feel.now),
    skeletons: feel.skeletons.filter(({ shownAt }) => shownAt >= at),
  };
}

/** Fills `results` press by press, so a run that is cut off keeps what it has. */
async function pressAll(run, url, size, result) {
  const { presses: results } = result;
  const { page } = run;
  const find = () => page.evaluate(findControls, { forbidden, most: limits.presses });
  const controls = await find();

  result.controls = controls.map(({ label }) => label);
  for (const control of controls) {
    // Marks get lost when React draws again.
    const again = (await find()).find(({ kind }) => kind === control.kind);

    if (!again) {
      results.push({ press: control.label, error: "gone" });
      continue;
    }
    const before = await snapshot(page);
    const calls = [];
    const note = (request) => {
      if (request.url().startsWith(publicApiUrl) && request.method() !== "OPTIONS") calls.push(`${request.method()} ${request.url().slice(publicApiUrl.length + 1)}`);
    };

    page.on("request", note);
    let isSelection = false;

    try {
      // A chosen tab or option does not go back by itself.
      isSelection = await page.locator(`[data-feel="${again.id}"]`).evaluate((element) => element.matches('[role="tab"], [aria-selected], [role="radio"]'));
      const choice = () => page.locator(`[data-feel="${again.id}"]`).getAttribute("aria-selected", { timeout: 500 }).catch(() => null);
      const chosenBefore = await choice();
      const result = await press(run, again, size);
      const isChosen = chosenBefore === "false" && await choice() === "true";
      const after = await snapshot(page).catch(() => null);

      results.push({ ...result, opened: isChosen || (after ? after.url !== before.url || after.dialogs > before.dialogs || after.states !== before.states : true), calls });
    } catch (error) {
      results.push({ press: control.label, error: error.message.split("\n")[0].slice(0, 160), calls });
    }
    page.off("request", note);
    // Back to the same state: Escape closes a sheet, anything else needs the page again.
    let now = await snapshot(page).catch(() => null);

    if (now && !isSame(now, before) && now.dialogs > before.dialogs) {
      await page.keyboard.press("Escape");
      await sleep(400);
      now = await snapshot(page).catch(() => null);
    }
    // What opens in place closes with a second press.
    if (now && !isSame(now, before) && now.url === before.url) {
      await page.locator(`[data-feel="${again.id}"]`).click({ timeout: 500 }).catch(() => {});
      await sleep(300);
      now = await snapshot(page).catch(() => null);
    }
    if (isSelection || !now || !isSame(now, before)) await reload(run, url);
  }
}

/** Writes what it measures into `result`. A page that stops answering is cut off after `limits.runMs`. */
async function oneRun(browser, result, { storageState, directory }) {
  const { route: name, size, person, url } = result;
  const startedAt = Date.now();
  const run = await open(browser, size, storageState);
  const { page, screen, recording } = run;
  let isCutOff = false;
  const deadline = setTimeout(() => {
    isCutOff = true;
    void run.context.close().catch(() => {});
  }, limits.runMs);

  try {
    const response = await page.goto(`${publicOrigin}${url}`, { timeout: 30_000, waitUntil: "load" });

    await arrive(page, 5_000);
    await sleep(500);
    // After the redirects of the server and of the browser.
    Object.assign(result, { status: response?.status(), arrived: page.url().replace(publicOrigin, "") });
    const { feel, origin, now } = await page.evaluate(() => ({ feel: { ...window.__feel, skeletons: window.__feel.replaced(), replaced: undefined }, origin: performance.timeOrigin, now: performance.now() }));

    recording.keep = false;
    result.sheet = path.join(directory, `${name}-${size}-${person}.jpg`);
    result.load = { shift: shiftsOf(feel.shifts.filter(({ recent }) => !recent)), tasks: tasksOf(feel, 0, now), skeletons: feel.skeletons, ms: round(now) };
    await contactSheet(browser, size, screen, origin, Math.min(now, limits.loadMs), result.sheet, `${name} ${size} ${person} ${url}`);
    result.presses = [];
    await pressAll(run, url, size, result);
  } finally {
    clearTimeout(deadline);
    if (isCutOff) result.notReached = result.controls?.slice(result.presses.length);
    result.seconds = round((Date.now() - startedAt) / 1000);
    await run.context.close().catch(() => {});
  }
}

/** Every number of every run as a row; `worst` is the number against what a visitor would still accept. */
function rows(runs) {
  const list = [];

  for (const { route, size, person, load: loaded, presses, notReached, error } of runs) {
    const row = (what, value, unit, budget, element) => list.push({ route, size, person, what, value, unit, worst: round(value / budget, 2), element: (element ?? "").replaceAll("|", "/").slice(0, 170) });
    const skeletons = (found, where) => {
      for (const { name, skeleton, content, shownMs, why } of found) {
        if (!content) {
          if (shownMs === null) row(`skeleton stays ${where}`, skeleton.height, "px", budgets.skeleton, name);
          else row(`skeleton not compared ${where}`, shownMs, "ms", shownMs || 1, `${name}: ${why}`);
          continue;
        }
        const { height: tall } = sizes[size].context.viewport;
        const top = content.top - skeleton.top;
        const left = content.left - skeleton.left;
        const width = content.width - skeleton.width;
        // Below the edge of the screen nobody sees the skeleton end.
        const height = Math.min(content.height, tall) - Math.min(skeleton.height, tall);

        row(`skeleton vs content ${where}`, Math.max(...[top, left, width, height].map(Math.abs)), "px", budgets.skeleton, `${name}: top ${skeleton.top} -> ${content.top}, left ${skeleton.left} -> ${content.left}, width ${skeleton.width} -> ${content.width}, height ${skeleton.height} -> ${content.height}, ${shownMs} ms, ${content.element}`);
      }
    };

    if (error) row("run failed", 1, "", 0.01, error);
    if (notReached?.length) row("presses not reached", notReached.length, "", notReached.length, notReached.map((label) => `«${label}»`).join(" "));
    if (!loaded) continue;
    if (loaded.shift.value > 0) row("load shift", loaded.shift.value, "", budgets.shift, loaded.shift.moved[0]);
    for (const task of loaded.tasks) row("load task", task.ms, "ms", budgets.task, `at ${task.at} ms ${task.by ?? ""}`);
    skeletons(loaded.skeletons, "on load");
    for (const found of presses ?? []) {
      const what = `«${found.press}»`;

      if (found.error) {
        row("press failed", 1, "", 1, `${what} ${found.error}`);
        continue;
      }
      if (found.left !== undefined) {
        row("press left", 1, "", 1, `${what} -> ${found.left}`);
        continue;
      }
      if (found.shift?.value > 0) row("press shift", found.shift.value, "", budgets.shift, `${what} ${found.shift.moved[0] ?? ""}`);
      for (const task of found.tasks ?? []) row("press task", task.ms, "ms", budgets.task, `${what} at ${task.at} ms ${task.by ?? ""}`);
      const change = found.paintsByItself ? found.domMs : found.changeMs;
      const opened = `${what} ${found.opened ? "(opened)" : "(nothing opened)"}`;

      if (change !== null && change !== undefined) row(found.paintsByItself ? "press to change (DOM)" : "press to change", change, "ms", budgets.change, opened);
      else if (found.paintsByItself) row("press not measurable", 1, "", 1, `${opened}: the page paints by itself and nothing of the press changed the DOM`);
      else row("press shows nothing", found.waitedMs, "ms", budgets.change, opened);
      skeletons(found.skeletons ?? [], `after ${what}`);
    }
  }

  return list.sort((a, b) => b.worst - a.worst);
}

const text = (list) => `| worst | number | what | route | size | person | element |\n| --- | --- | --- | --- | --- | --- | --- |\n${list.map((row) => `| ${row.worst} | ${row.value} ${row.unit} | ${row.what} | ${row.route} | ${row.size} | ${row.person} | ${row.element} |`).join("\n")}\n`;

const chosen = (flag, all) => {
  const wanted = flag ? flag.split(",") : all;
  const unknown = wanted.filter((word) => !all.includes(word));

  if (unknown.length > 0) throw new Error(`feel: unknown ${unknown.join(", ")}; known: ${all.join(", ")}`);

  return wanted;
};

/** `guestCart` gives the cookies of a guest with one item: a cart and a checkout without one show nothing. */
export async function measureFeel(browser, { flags, out, guestCart, fetchPlain }) {
  const names = chosen(flags.routes, Object.keys(routes));
  const people = chosen(flags.people, ["guest", "member"]);
  const widths = chosen(flags.sizes, Object.keys(sizes));
  const directory = out.replace(/\.json$/u, "");
  const states = {
    guest: undefined,
    member: people.includes("member") ? await signIn(browser) : undefined,
    cart: people.includes("guest") && names.some((name) => name === "cart" || name === "checkout") ? { cookies: await guestCart(), origins: [] } : undefined,
  };
  const runs = [];

  mkdirSync(directory, { recursive: true });
  // Twice each, so the server is warm and a page that is stored after its first visit is stored.
  for (const url of [...names, ...names].map((name) => routes[name])) await fetchPlain(url);
  for (const name of names) {
    for (const size of widths) {
      for (const person of people) {
        const storageState = person === "member" ? states.member : name === "cart" || name === "checkout" ? states.cart : states.guest;
        const startedAt = Date.now();

        const result = { route: name, url: routes[name], size, person };

        runs.push(result);
        try {
          await oneRun(browser, result, { storageState, directory });
        } catch (error) {
          result.error = error.message.split("\n")[0].slice(0, 200);
        }
        process.stderr.write(`rig: feel ${name} ${size} ${person} ${Math.round((Date.now() - startedAt) / 1000)} s\n`);
        writeFileSync(`${directory}.txt`, text(rows(runs)));
      }
    }
  }
  process.stdout.write(`\n### feel, the 30 worst of ${directory}.txt\n\n${text(rows(runs).slice(0, 30))}`);

  return runs;
}
