import assert from "node:assert/strict";
import test from "node:test";

import { onlineManager } from "@tanstack/react-query";
import { refusal, runFeature } from "@test/run-feature";

import { signedInEvent, signedOutEvent, type ToastMessage } from "@/shared/lib";

import type * as StockAlertFeature from "./stock-alert.feature.client";

const member = "nexload_sid_set=1";
const me = { displayName: null, id: 1, phone: "+989120000000", requiresProfileCompletion: false };
const conflict = (reason: string) => Response.json(
  { code: "CONFLICT", data: { reason }, defined: true, message: "تداخل", status: 409 },
  { status: 409 },
);
let tabs = 0;

/** The requests live as long as the tab of the visitor, so each test opens a tab of its own. */
async function openTab() {
  const listeners = new Map<string, () => void>();
  const tab = { addEventListener: (name: string, listener: () => void) => void listeners.set(name, listener) };

  tabs += 1;
  Object.defineProperty(globalThis, "window", { configurable: true, value: tab });
  const { useStockAlert } = await import(`./stock-alert.feature.client.ts?tab=${tabs}`) as typeof StockAlertFeature;

  Reflect.deleteProperty(globalThis, "window");

  /** Tells the page that the session changed, as the rest of the shop does. */
  const announce = (event: string) => {
    listeners.get(event)?.();
    window.dispatchEvent(new Event(event));
  };

  return { announce, signIn: () => announce(signedInEvent), useStockAlert };
}

async function run(answers: Record<string, unknown>, cookie = member) {
  const { signIn, useStockAlert } = await openTab();
  const told: ToastMessage[] = [];
  const page = await runFeature(
    () => useStockAlert(13, { tell: (message) => void told.push(message) }),
    { answers: { "GET /auth/me": me, ...answers }, cookie },
  );
  // The list is asked in an effect, which React runs as the mount ends: its answer needs one more turn.
  await page.act(() => undefined);
  const asked = () => page.calls.map(({ method, path }) => `${method} ${path}`).filter((call) => call !== "GET /auth/me");

  return { asked, page, signIn, told };
}

const off = { "GET /stock-alerts": { variantIds: [] } };

test("a member asks for the message and takes the request back with the same button", async () => {
  const { asked, page, told } = await run({
    ...off,
    "DELETE /stock-alerts/13": { variantIds: [] },
    "POST /stock-alerts": { variantIds: [13] },
  });

  assert.equal(page.now.isOn, false);
  await page.act(({ press }) => press());
  assert.equal(page.now.isOn, true);
  await page.act(({ press }) => press());

  assert.equal(page.now.isOn, false);
  assert.deepEqual(told, [
    { description: "به‌محض موجود شدن کالا به شما اطلاع می‌دهیم.", title: "اطلاع‌رسانی موجودی فعال شد", tone: "success" },
    { title: "اطلاع‌رسانی موجودی غیرفعال شد", tone: "info" },
  ]);
  assert.deepEqual(asked(), ["GET /stock-alerts", "POST /stock-alerts", "DELETE /stock-alerts/13"]);
  assert.deepEqual(page.calls.find(({ method }) => method === "POST")?.body, { variantId: 13 });
  await page.close();
});

test("a guest is asked to sign in, and the request is sent after that", async () => {
  let variantIds: number[] = [];
  const { asked, page, signIn, told } = await run({
    "GET /stock-alerts": () => ({ variantIds }),
    "POST /stock-alerts": () => {
      variantIds = [13];

      return { variantIds };
    },
  }, "");

  await page.act(({ press }) => press());
  assert.deepEqual(page.gates.map(({ reason }) => reason), ["برای فعال‌سازی اطلاع‌رسانی موجودی کالا، لطفاً وارد حساب کاربری خود شوید."]);
  assert.deepEqual([page.calls, told.map(({ title }) => title)], [[], ["ورود به حساب کاربری لازم است"]]);
  document.cookie = member;
  await page.act(() => {
    signIn();
    page.gates[0]?.onSignedIn?.();
  });

  assert.equal(page.now.isOn, true);
  assert.equal(asked().filter((call) => call === "POST /stock-alerts").length, 1);
  assert.equal(page.gates.length, 1);
  await page.close();
});

test("a refusal says why: the product came back, or the shop sends no messages now", async () => {
  for (const [reason, text] of [
    ["in-stock", "این مدل همین حالا موجود است و می‌توانید آن را بخرید. صفحه را دوباره باز کنید."],
    ["not-offered", "فعلاً نمی‌توانیم با پیامک خبر بدهیم، پس درخواستی ثبت نشد."],
  ] as const) {
    const { page, told } = await run({ ...off, "POST /stock-alerts": conflict(reason) });

    await page.act(({ press }) => press());

    assert.deepEqual([page.now.isOn, told], [false, [{ title: text, tone: "warning" }]]);
    await page.close();
  }
});

test("a shop that said no is not asked again", async () => {
  const { page, told } = await run({ ...off, "POST /stock-alerts": conflict("not-offered") });

  await page.act(({ press }) => press());
  await page.act(({ press }) => press());

  assert.equal(page.calls.filter(({ method }) => method === "POST").length, 1);
  assert.equal(told.length, 2);
  await page.close();
});

test("an unknown list is not «no request»: the press reads it again", async () => {
  let isDown = true;
  const { asked, page } = await run({
    "GET /stock-alerts": () => (isDown ? refusal(503, "SERVICE_UNAVAILABLE", "در دسترس نیست.") : { variantIds: [13] }),
  });

  assert.equal(page.now.isOn, false);
  isDown = false;
  await page.act(({ press }) => press());

  assert.equal(page.now.isOn, true);
  assert.deepEqual(asked(), ["GET /stock-alerts", "GET /stock-alerts"]);
  await page.close();
});

test("a request that failed says so and can be pressed again", async () => {
  const { page, told } = await run({ ...off, "POST /stock-alerts": refusal(503, "SERVICE_UNAVAILABLE", "بعداً دوباره امتحان کنید.") });

  await page.act(({ press }) => press());
  await page.act(({ press }) => press());

  assert.deepEqual([page.now.isOn, told], [false, Array(2).fill({ title: "بعداً دوباره امتحان کنید.", tone: "danger" })]);
  await page.close();
});

test("the button waits until the requests of the visitor are known", async () => {
  let answer: (list: unknown) => void = () => undefined;
  const { asked, page } = await run({ "GET /stock-alerts": () => new Promise((resolve) => (answer = resolve)) });

  await page.act(({ press }) => press());
  assert.deepEqual(asked(), ["GET /stock-alerts"]);
  await page.act(() => answer({ variantIds: [13] }));

  assert.equal(page.now.isOn, true);
  await page.close();
});

/** A member on a page with the bells of two variants. */
async function runTwo(answers: Record<string, unknown>) {
  const { announce, useStockAlert } = await openTab();
  const told: ToastMessage[] = [];
  const tell = (message: ToastMessage) => void told.push(message);
  const page = await runFeature(
    () => [useStockAlert(13, { tell }), useStockAlert(14, { tell })] as const,
    { answers: { "GET /auth/me": me, ...answers }, cookie: member },
  );
  await page.act(() => undefined);
  const asked = () => page.calls.map(({ method, path }) => `${method} ${path}`).filter((call) => call !== "GET /auth/me");
  const isOn = () => page.now.map((bell) => bell.isOn);

  return { announce, asked, isOn, page, told };
}

const down = () => refusal(503, "SERVICE_UNAVAILABLE", "بعداً دوباره امتحان کنید.");

test("one list serves every bell of the page", async () => {
  const { asked, isOn, page } = await runTwo({ "GET /stock-alerts": { variantIds: [14] } });

  assert.deepEqual(isOn(), [false, true]);
  assert.deepEqual(asked(), ["GET /stock-alerts"]);
  await page.close();
});

test("a refusal or a lost answer reads the list again, so the bell shows what the shop holds", async () => {
  for (const [answer, text] of [
    [conflict("too-many"), "بیشترین تعداد درخواست را ثبت کرده‌اید. اول یکی از درخواست‌های قبلی را لغو کنید."],
    [down(), "بعداً دوباره امتحان کنید."],
  ] as const) {
    let variantIds: number[] = [];
    const { asked, isOn, page, told } = await runTwo({
      "GET /stock-alerts": () => ({ variantIds }),
      "POST /stock-alerts": () => {
        variantIds = [13];

        return answer;
      },
    });

    await page.act(([bell]) => bell.press());

    assert.deepEqual([isOn(), told.map(({ title }) => title)], [[true, false], [text]]);
    assert.deepEqual(asked(), ["GET /stock-alerts", "POST /stock-alerts", "GET /stock-alerts"]);
    await page.close();
  }
});

test("a list that was on its way during a press does not take the press back", async () => {
  let release: (list: unknown) => void = () => undefined;
  let lists = 0;
  let posts = 0;
  const { isOn, page } = await runTwo({
    "GET /stock-alerts": () => {
      lists += 1;
      if (lists === 2) return new Promise((resolve) => (release = resolve));

      return { variantIds: posts > 1 ? [14] : [] };
    },
    "POST /stock-alerts": () => (++posts === 1 ? down() : { variantIds: [14] }),
  });

  await page.act(([bell]) => bell.press());
  await page.act(([, bell]) => bell.press());
  await page.act(() => release({ variantIds: [] }));

  assert.deepEqual(isOn(), [false, true]);
  await page.close();
});

test("a list of the member who just signed out is not shown", async () => {
  let release: (list: unknown) => void = () => undefined;
  const { announce, isOn, page } = await runTwo({ "GET /stock-alerts": () => new Promise((resolve) => (release = resolve)) });

  await page.act(() => {
    document.cookie = "nexload_sid_set=; max-age=0";
    announce(signedOutEvent);
  });
  await page.act(() => release({ variantIds: [13] }));

  assert.deepEqual(isOn(), [false, false]);
  await page.act(([bell]) => bell.press());
  assert.equal(page.gates.length, 1);
  await page.close();
});

test("when the shop stops offering the SMS, the offer goes away for every variant", async () => {
  const { asked, page, told } = await runTwo({ ...off, "POST /stock-alerts": conflict("not-offered") });

  await page.act(([bell]) => bell.press());
  await page.act(([, bell]) => bell.press());

  assert.equal(asked().filter((call) => call === "POST /stock-alerts").length, 1);
  assert.deepEqual(told, Array(2).fill({ title: "فعلاً نمی‌توانیم با پیامک خبر بدهیم، پس درخواستی ثبت نشد.", tone: "warning" }));
  await page.close();
});

test("a session that ended turns the member into a guest", async () => {
  const { asked, isOn, page } = await runTwo({
    "DELETE /stock-alerts/13": refusal(401, "UNAUTHORIZED", "وارد شوید."),
    "GET /stock-alerts": { variantIds: [13, 14] },
  });

  await page.act(([bell]) => bell.press());
  assert.deepEqual([isOn(), page.gates.length], [[false, false], 1]);
  await page.act(([, bell]) => bell.press());

  assert.equal(page.gates.length, 2);
  assert.deepEqual(asked(), ["GET /stock-alerts", "DELETE /stock-alerts/13"]);
  await page.close();
});

/** Answers that the test gives when it wants to. */
const held = () => {
  const answers: Array<(value: unknown) => void> = [];

  return { answers, wait: () => new Promise((resolve) => void answers.push(resolve)) };
};

test("presses on two bells are sent one after the other, so an older answer never replaces a newer one", async () => {
  const post = held();
  const { asked, isOn, page } = await runTwo({ ...off, "POST /stock-alerts": post.wait });

  await page.act(([bell]) => bell.press());
  await page.act(([, bell]) => bell.press());
  assert.equal(asked().filter((call) => call === "POST /stock-alerts").length, 1);
  await page.act(() => post.answers[0]?.({ variantIds: [13] }));
  await page.act(() => post.answers[1]?.({ variantIds: [13, 14] }));

  assert.deepEqual(isOn(), [true, true]);
  await page.close();
});

test("a press that still waited when somebody else signed in is not sent, and the one on its way writes nothing", async () => {
  const post = held();
  let variantIds: number[] = [];
  const { announce, asked, isOn, page } = await runTwo({ "GET /stock-alerts": () => ({ variantIds }), "POST /stock-alerts": post.wait });

  await page.act(([bell]) => bell.press());
  await page.act(([, bell]) => bell.press());
  await page.act(() => announce(signedOutEvent));
  variantIds = [14];
  await page.act(() => announce(signedInEvent));
  await page.act(() => post.answers[0]?.({ variantIds: [13] }));

  assert.equal(asked().filter((call) => call === "POST /stock-alerts").length, 1);
  assert.deepEqual(isOn(), [false, true]);
  await page.close();
});

test("a «not offered» outlives the reading that the failure of the press before it started", async () => {
  const list = held();
  const post = held();
  let lists = 0;
  const { page, told } = await runTwo({
    "GET /stock-alerts": () => (++lists === 1 ? { variantIds: [] } : list.wait()),
    "POST /stock-alerts": post.wait,
  });

  // The second press waits behind the first, so the reading after the failure starts while it is on its way.
  await page.act(([bell]) => bell.press());
  await page.act(([, bell]) => bell.press());
  await page.act(() => post.answers[0]?.(down()));
  await page.act(() => post.answers[1]?.(conflict("not-offered")));
  await page.act(() => list.answers[0]?.({ variantIds: [] }));
  await page.act(([bell]) => bell.press());

  assert.equal(post.answers.length, 2);
  assert.equal(told.at(-1)?.title, "فعلاً نمی‌توانیم با پیامک خبر بدهیم، پس درخواستی ثبت نشد.");
  await page.close();
});

test("a press without a line fails at once and is not sent later", async () => {
  const { asked, page, told } = await runTwo({
    ...off,
    "POST /stock-alerts": () => {
      throw new TypeError("fetch failed");
    },
  });

  onlineManager.setOnline(false);
  try {
    await page.act(([bell]) => bell.press());
    assert.deepEqual(told.map(({ tone }) => tone), ["danger"]);
    await page.act(() => onlineManager.setOnline(true));

    assert.equal(asked().filter((call) => call === "POST /stock-alerts").length, 1);
  } finally {
    onlineManager.setOnline(true);
    await page.close();
  }
});
