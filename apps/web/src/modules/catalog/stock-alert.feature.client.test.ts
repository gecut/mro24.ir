import assert from "node:assert/strict";
import test from "node:test";

import { refusal, runFeature } from "@test/run-feature";

import { signedInEvent, type ToastMessage } from "@/shared/lib";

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

  return { signIn: () => listeners.get(signedInEvent)?.(), useStockAlert };
}

async function run(answers: Record<string, unknown>, cookie = member) {
  const { signIn, useStockAlert } = await openTab();
  const told: ToastMessage[] = [];
  const page = await runFeature(
    () => useStockAlert(13, { tell: (message) => void told.push(message) }),
    { answers: { "GET /auth/me": me, ...answers }, cookie },
  );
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
