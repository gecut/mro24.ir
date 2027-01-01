import assert from "node:assert/strict";
import test from "node:test";

import { keptPage, refusal, runFeature } from "@test/run-feature";
import { createElement, type ReactNode } from "react";

import type { ToastMessage } from "@/shared/lib";

import { CartProvider, useCart } from "@/modules/carts/features";

import type { CheckoutState } from "./_state.types";

import { type CheckoutCustomer, useCheckoutPanel } from "./panel.feature.client";

const home = { addressLine: "خیابان یک", city: "تهران", id: 11, isDefault: true, label: "خانه", position: null };
const office = { ...home, id: 12, label: "محل کار" };
const post = { deliveryEstimate: "۲ روز", description: null, id: 31, paymentMode: "prepaid", price: 80_000, title: "پست" };
const courier = { ...post, id: 32, price: 120_000, title: "پیک" };
const cart = { id: "c", items: [{ id: 1, lineTotal: 1_000_000, quantity: 2, variant: { id: 7 } }], subtotal: 1_000_000 };
const emptyCart = { id: "c", items: [], subtotal: 0 };

/** The answer of the shop for a choice, with only the fields that the feature reads. */
function previewOf({ addressId = 11, finalAmount = 1_080_000, methods = [post, courier], shippingId = 31 as null | number, status = "not-applied" } = {}) {
  return {
    addresses: [home, office],
    availableShippingMethods: methods,
    discountResult: { status },
    finalAmount,
    selectedAddressId: addressId,
    selectedShippingMethodId: shippingId,
  };
}

function stateOf(preview = previewOf()): CheckoutState {
  return {
    addressId: String(preview.selectedAddressId),
    addresses: preview.addresses,
    cart,
    preview,
    previewFailure: null,
    shippingMethodId: String(preview.selectedShippingMethodId ?? ""),
    waitingOrderId: null,
  } as unknown as CheckoutState;
}

const customer: CheckoutCustomer = { id: "3", name: "علی رضایی", phone: "+989121234567" };
const me = { displayName: "علی رضایی", id: 3 };
const signedOut = refusal(401, "UNAUTHORIZED", "وارد شوید.");

type Setting = { cookie?: string; draft?: object; of?: CheckoutCustomer };

/** The checkout of a member with a good session; `told` holds every short message. */
async function run(answers: Record<string, unknown>, initial = stateOf(), { cookie = "nexload_sid_set=1", draft, of = customer }: Setting = {}) {
  const told: ToastMessage[] = [];
  let isFirst = draft !== undefined;
  const page = await runFeature(() => {
    // The browser of the test is new, so the draft of the visit before is put there with the first render.
    if (isFirst) window.sessionStorage.setItem("checkout-draft", JSON.stringify(draft));
    isFirst = false;

    return useCheckoutPanel({ customer: of, initial, tell: (message) => void told.push(message) });
  }, { answers: { "GET /auth/me": me, "GET /cart": cart, ...answers }, cookie, within: CartProvider });

  return Object.assign(page, { told });
}
/** The amount that the button to pay shows. */
const amountOf = ({ now }: Awaited<ReturnType<typeof run>>) => now.preview?.finalAmount ?? null;
const bodiesOf = (calls: { body: unknown; path: string }[], path: string) => calls.filter((call) => call.path === path).map(({ body }) => body as Record<string, unknown>);
const paths = (calls: { method: string; path: string }[]) => calls.map(({ method, path }) => `${method} ${path}`);

test("paying places the order with the shown amount and opens the gateway", async () => {
  const page = await run({
    "GET /cart": emptyCart,
    "POST /checkout/orders": { id: 7 },
    "POST /payments/attempts": { redirectUrl: "https://gateway.test/7" },
  });

  assert.deepEqual(page.now.can, { choose: true, pay: true });
  await page.act(({ pay }) => pay());

  const [order] = bodiesOf(page.calls, "/checkout/orders");

  assert.deepEqual({ ...order, idempotencyKey: "" }, { addressId: 11, expectedTotal: 1_080_000, idempotencyKey: "", shippingMethodId: 31 });
  assert.equal(bodiesOf(page.calls, "/payments/attempts")[0]?.orderId, 7);
  assert.deepEqual(page.left, ["https://gateway.test/7"]);
  // The page is on its way to the gateway, so nothing may be pressed again.
  assert.equal(page.now.isPending, true);
  await page.close();
});

test("a second press while the first one is on its way orders once", async () => {
  const page = await run({
    "GET /cart": emptyCart,
    "POST /checkout/orders": { id: 8 },
    "POST /payments/attempts": { redirectUrl: "https://gateway.test/8" },
  });

  await page.act(({ pay }) => {
    void pay();

    return pay();
  });

  assert.equal(bodiesOf(page.calls, "/checkout/orders").length, 1);
  assert.equal(bodiesOf(page.calls, "/payments/attempts").length, 1);
  await page.close();
});

test("a gateway that does not open leaves the order, and the next press pays the same one", async () => {
  let isDown = true;
  const page = await run({
    "GET /cart": emptyCart,
    "POST /checkout/orders": { id: 9 },
    "POST /payments/attempts": () => (isDown ? refusal(503, "SERVICE_UNAVAILABLE", "درگاه پاسخ نمی‌دهد.") : { redirectUrl: "https://gateway.test/9" }),
  });

  await page.act(({ pay }) => pay());
  assert.equal(page.now.unpaidOrderId, 9);
  assert.deepEqual(page.now.can, { choose: false, pay: true });
  assert.equal(page.now.notice?.tone, "warning");
  assert.equal(page.now.isPending, false);
  isDown = false;
  await page.act(({ pay }) => pay());

  assert.equal(bodiesOf(page.calls, "/checkout/orders").length, 1);
  const attempts = bodiesOf(page.calls, "/payments/attempts");

  assert.equal(attempts.length, 2);
  assert.equal(attempts[0]?.idempotencyKey, attempts[1]?.idempotencyKey);
  assert.deepEqual(page.left, ["https://gateway.test/9"]);
  await page.close();
});

test("a changed total orders nothing, shows the new amount and asks to pay again with the same key", async () => {
  let isOld = true;
  const page = await run({
    "POST /checkout/orders": () => (isOld ? refusal(409, "PRICE_CHANGED", "مبلغ سفارش تغییر کرده است.") : { id: 10 }),
    "POST /checkout/preview": previewOf({ finalAmount: 1_200_000 }),
    "POST /payments/attempts": { redirectUrl: "https://gateway.test/10" },
  });

  await page.act(({ pay }) => pay());
  assert.equal(amountOf(page), 1_200_000);
  assert.equal(page.now.notice?.tone, "warning");
  assert.equal(page.now.isPending, false);
  assert.deepEqual(page.left, []);
  isOld = false;
  await page.act(({ pay }) => pay());

  const orders = bodiesOf(page.calls, "/checkout/orders");

  assert.deepEqual(orders.map(({ expectedTotal }) => expectedTotal), [1_080_000, 1_200_000]);
  assert.equal(orders[0]?.idempotencyKey, orders[1]?.idempotencyKey);
  assert.deepEqual(page.left, ["https://gateway.test/10"]);
  await page.close();
});

test("an old amount cannot be paid when the new one could not be read, until the visitor tries again", async () => {
  let isDown = true;
  const page = await run({
    "POST /checkout/orders": refusal(409, "PRICE_CHANGED", "مبلغ سفارش تغییر کرده است."),
    "POST /checkout/preview": () => (isDown ? refusal(503, "SERVICE_UNAVAILABLE", "سرویس در دسترس نیست.") : previewOf({ finalAmount: 1_300_000 })),
  });

  await page.act(({ pay }) => pay());
  assert.equal(amountOf(page), null);
  assert.deepEqual(page.now.failure, { kind: "failed", message: "مبلغ سفارش تغییر کرده است، اما مبلغ تازه خوانده نشد. هنوز سفارشی ثبت نشده است." });
  isDown = false;
  await page.act(({ reload }) => reload());

  assert.equal(amountOf(page), 1_300_000);
  assert.equal(page.now.isLoading, false);
  assert.equal(page.now.failure, null);
  await page.close();
});

test("an order that the shop refuses says why, and the visitor can press again", async () => {
  const page = await run({ "POST /checkout/orders": refusal(409, "CONFLICT", "درخواست با وضعیت فعلی سازگار نیست.") });

  await page.act(({ pay }) => pay());

  assert.deepEqual(page.now.notice, { text: "درخواست با وضعیت فعلی سازگار نیست.", tone: "danger" });
  assert.equal(page.now.isPending, false);
  assert.equal(page.now.unpaidOrderId, null);
  await page.close();
});

test("another address and another way of sending are priced again", async () => {
  const page = await run({
    "POST /checkout/preview": ({ body }: { body: { addressId: number; shippingMethodId: number } }) =>
      previewOf({ addressId: body.addressId, finalAmount: body.shippingMethodId === 32 ? 1_120_000 : 1_090_000, shippingId: body.shippingMethodId }),
  });

  await page.act(({ address }) => address.choose("12"));
  assert.equal(page.now.address.id, "12");
  assert.equal(amountOf(page), 1_090_000);
  await page.act(({ shipping }) => shipping.choose("32"));

  assert.deepEqual(bodiesOf(page.calls, "/checkout/preview"), [
    { addressId: 12, shippingMethodId: 31 },
    { addressId: 12, shippingMethodId: 32 },
  ]);
  assert.equal(page.now.shipping.selected?.title, "پیک");
  assert.equal(amountOf(page), 1_120_000);
  assert.equal(page.now.isPreviewPending, false);
  await page.close();
});

test("a late answer for an earlier address does not replace the last choice", async () => {
  const answers: Record<string, () => void> = {};
  const page = await run({
    "POST /checkout/preview": ({ body }: { body: { addressId: number } }) => new Promise((resolve) => {
      answers[body.addressId] = () => resolve(previewOf({ addressId: body.addressId, finalAmount: body.addressId === 11 ? 1_111_000 : 1_222_000 }));
    }),
  });

  await page.act(({ address }) => address.choose("12"));
  assert.deepEqual(page.now.can, { choose: true, pay: false });
  await page.act(({ address }) => address.choose("11"));
  await page.act(() => answers[11]?.());
  await page.act(() => answers[12]?.());

  assert.equal(page.now.address.id, "11");
  assert.equal(amountOf(page), 1_111_000);
  await page.close();
});

test("an address that nothing is sent to cannot be paid: the press leads back to the details with the reason", async () => {
  const page = await run({}, stateOf(previewOf({ methods: [], shippingId: null })));

  await page.act(({ pay }) => pay());

  assert.deepEqual(bodiesOf(page.calls, "/checkout/orders"), []);
  assert.equal(page.now.step.now, "details");
  assert.deepEqual(page.told, [{ title: "به این آدرس ارسال نداریم؛ آدرس دیگری انتخاب کنید.", tone: "warning" }]);
  await page.close();
});

test("a discount code is applied, ordered with, and taken off with the same button", async () => {
  const page = await run({
    "POST /checkout/orders": refusal(409, "CONFLICT", "درخواست با وضعیت فعلی سازگار نیست."),
    "POST /checkout/preview": ({ body }: { body: { discountCode?: string } }) =>
      (body.discountCode ? previewOf({ finalAmount: 980_000, status: "applied" }) : previewOf()),
  });

  await page.act(({ discount }) => discount.setInput(" OFF10 "));
  await page.act(({ discount }) => discount.submit());
  assert.equal(page.now.discount.input, "OFF10");
  assert.deepEqual(page.told, [{ title: "کد تخفیف اعمال شد", tone: "success" }]);
  assert.equal(amountOf(page), 980_000);
  await page.act(({ pay }) => pay());
  assert.equal(bodiesOf(page.calls, "/checkout/orders")[0]?.discountCode, "OFF10");
  await page.act(({ discount }) => discount.setInput(""));
  await page.act(({ discount }) => discount.submit());

  assert.equal(page.now.discount.input, "");
  assert.deepEqual(page.told.at(-1), { title: "کد تخفیف حذف شد", tone: "info" });
  assert.equal(amountOf(page), 1_080_000);
  assert.deepEqual(bodiesOf(page.calls, "/checkout/preview"), [
    { addressId: 11, discountCode: "OFF10", shippingMethodId: 31 },
    { addressId: 11, shippingMethodId: 31 },
  ]);
  await page.close();
});

test("a code that the cart cannot use is refused and keeps the amount", async () => {
  const page = await run({ "POST /checkout/preview": previewOf({ finalAmount: 999, status: "rejected" }) });

  await page.act(({ discount }) => discount.setInput("OFF10"));
  await page.act(({ discount }) => discount.submit());
  assert.deepEqual(page.told, [{ description: "این کد برای سبد فعلی قابل استفاده نیست.", title: "کد تخفیف نامعتبر است", tone: "danger" }]);
  assert.equal(page.now.discount.input, "OFF10");
  assert.equal(amountOf(page), 1_080_000);
  await page.close();
});

test("a code that does not exist is refused as a code, not as a message of the page", async () => {
  const page = await run({ "POST /checkout/preview": refusal(404, "NOT_FOUND", "مورد درخواستی پیدا نشد.") });

  await page.act(({ discount }) => discount.setInput("NOPE"));
  await page.act(({ discount }) => discount.submit());

  assert.deepEqual(page.told, [{ description: "این کد تخفیف پیدا نشد.", title: "کد تخفیف نامعتبر است", tone: "danger" }]);
  assert.equal(page.now.notice, null);
  await page.close();
});

test("a first amount that could not be read tells why, and a conflict does not offer the same again", async () => {
  const none = { ...stateOf(), addressId: "", addresses: [], preview: null, shippingMethodId: "" };
  const conflict = await run({}, { ...none, previewFailure: { kind: "conflict", message: "موجودی کافی نیست." } });

  assert.deepEqual(conflict.now.failure, { kind: "conflict", message: "موجودی کافی نیست." });
  await conflict.close();
  const page = await run({ "POST /checkout/preview": () => Promise.reject(new Error("offline")) }, { ...none, previewFailure: { kind: "failed", message: "سرویس در دسترس نیست." } });

  assert.deepEqual(page.now.failure, { kind: "failed", message: "سرویس در دسترس نیست." });
  await page.act(({ reload }) => reload());

  // The newest reason replaces the first one.
  assert.deepEqual(page.now.failure, { kind: "failed", message: "ارتباط با سرویس فروشگاه برقرار نشد." });
  await page.close();
});

test("the cart is read again as soon as the order exists, because its goods left it", async () => {
  const page = await run({
    "GET /cart": emptyCart,
    "POST /checkout/orders": { id: 14 },
    "POST /payments/attempts": { redirectUrl: "https://gateway.test/14" },
  });

  await page.act(({ pay }) => pay());

  assert.deepEqual(paths(page.calls).filter((path) => path !== "POST /payments/attempts" && path !== "GET /auth/me"), ["POST /checkout/orders", "GET /cart"]);
  await page.close();
});

/** An answer of the shop that the test gives when it wants to. */
function later() {
  let answer = (_value: unknown) => {};
  const value = new Promise((resolve) => {
    answer = resolve;
  });

  return { answer: (given: unknown) => answer(given), value };
}

type Page = Awaited<ReturnType<typeof run>>;
/** Every way to change what is ordered. */
async function tryEveryChoice(page: Page) {
  await page.act(({ address }) => address.choose("12"));
  await page.act(({ shipping }) => shipping.choose("32"));
  await page.act(({ discount }) => discount.setInput("OFF10"));
  await page.act(({ discount }) => discount.submit());
  await page.act(({ reload }) => reload());
}
function assertFirstChoice({ calls, now }: Page) {
  assert.equal(now.address.id, "11");
  assert.equal(now.shipping.id, "31");
  assert.equal(now.discount.input, "");
  assert.equal(now.preview?.finalAmount, 1_080_000);
  assert.equal(now.isLoading, false);
  assert.deepEqual(bodiesOf(calls, "/checkout/preview"), []);
}
const comeBack = () => window.dispatchEvent(Object.assign(new Event("pageshow"), { persisted: true }));

test("nothing of the order changes while its payment is on its way, and one order is placed", async () => {
  const order = later();
  const page = await run({
    "GET /cart": emptyCart,
    "POST /checkout/orders": () => order.value,
    "POST /checkout/preview": previewOf({ addressId: 12, finalAmount: 999 }),
    "POST /payments/attempts": { redirectUrl: "https://gateway.test/20" },
  });

  await page.act(({ pay }) => pay());
  // The button to pay stays enabled, so it keeps the focus.
  assert.deepEqual(page.now.can, { choose: false, pay: true });
  await tryEveryChoice(page);
  assertFirstChoice(page);
  await page.act(() => order.answer({ id: 20 }));
  // The browser is on its way to the gateway.
  assert.equal(page.now.isPending, true);
  assert.deepEqual(page.now.can, { choose: false, pay: true });
  await tryEveryChoice(page);
  await page.act(({ pay }) => pay());

  assertFirstChoice(page);
  assert.equal(bodiesOf(page.calls, "/checkout/orders").length, 1);
  assert.equal(bodiesOf(page.calls, "/payments/attempts").length, 1);
  assert.deepEqual(page.left, ["https://gateway.test/20"]);
  await page.close();
});

test("a code that is typed or applied stays as it is while the payment is on its way", async () => {
  const presses = [later(), later()];
  let press = 0;
  const page = await run({
    "GET /cart": emptyCart,
    "POST /checkout/orders": () => presses[press++]?.value,
    "POST /checkout/preview": previewOf({ finalAmount: 900_000, status: "applied" }),
    "POST /payments/attempts": { redirectUrl: "https://gateway.test/26" },
  });

  // Typed only: a press does not apply it any more.
  await page.act(({ discount }) => discount.setInput("OFF10"));
  await page.act(({ pay }) => pay());
  await page.act(({ discount }) => discount.submit());
  assert.deepEqual(bodiesOf(page.calls, "/checkout/preview"), []);
  assert.equal(amountOf(page), 1_080_000);
  assert.deepEqual(page.told, []);

  // Applied: a press does not take it off any more.
  await page.act(() => presses[0]?.answer(refusal(403, "FORBIDDEN", "اجازهٔ این کار را ندارید.")));
  await page.act(({ discount }) => discount.submit());
  assert.equal(amountOf(page), 900_000);
  await page.act(({ pay }) => pay());
  await page.act(({ discount }) => discount.submit());
  assert.equal(bodiesOf(page.calls, "/checkout/preview").length, 1);
  assert.equal(page.now.discount.input, "OFF10");
  await page.act(() => presses[1]?.answer({ id: 26 }));
  await page.close();
});

test("a choice in the same moment as the press to pay does not change the order", async () => {
  const page = await run({
    "POST /checkout/orders": refusal(409, "CONFLICT", "درخواست با وضعیت فعلی سازگار نیست."),
    "POST /checkout/preview": previewOf({ addressId: 12 }),
  });

  await page.act(({ address, pay }) => {
    void pay();
    address.choose("12");
  });
  assert.equal(page.now.address.id, "11");
  assert.deepEqual(bodiesOf(page.calls, "/checkout/preview"), []);
  await page.close();
});

test("the amounts of an old choice cannot be paid while the new ones are on their way", async () => {
  const amounts = later();
  const page = await run({ "POST /checkout/preview": () => amounts.value });

  await page.act(({ address, pay }) => {
    address.choose("12");

    return pay();
  });
  await page.act(({ pay }) => pay());
  assert.equal(page.now.can.pay, false);
  assert.equal(page.now.isPending, false);
  await page.act(() => amounts.answer(previewOf({ addressId: 12, finalAmount: 1_090_000 })));

  assert.equal(page.now.can.pay, true);
  assert.equal(amountOf(page), 1_090_000);
  assert.deepEqual(bodiesOf(page.calls, "/checkout/orders"), []);
  await page.close();
});

test("an order waits for a discount code that is on its way", async () => {
  const amounts = later();
  const page = await run({ "POST /checkout/preview": () => amounts.value });

  await page.act(({ discount }) => discount.setInput("OFF10"));
  await page.act(({ discount }) => discount.submit());
  assert.equal(page.now.discount.canSubmit, false);
  await page.act(({ discount }) => discount.submit());
  await page.act(({ pay }) => pay());
  await page.act(() => amounts.answer(previewOf({ finalAmount: 980_000, status: "applied" })));

  assert.equal(amountOf(page), 980_000);
  assert.equal(bodiesOf(page.calls, "/checkout/preview").length, 1);
  assert.deepEqual(bodiesOf(page.calls, "/checkout/orders"), []);
  await page.close();
});

test("nothing can be paid while the whole checkout is read again, and a late first state does not replace a newer choice", async () => {
  const first = later();
  const page = await run({
    "POST /checkout/preview": ({ body }: { body: { addressId?: number } }) => (body.addressId ? previewOf({ addressId: 12, finalAmount: 1_090_000 }) : first.value),
  });

  await page.act(({ reload }) => reload());
  assert.equal(page.now.isLoading, true);
  assert.equal(page.now.can.pay, false);
  await page.act(({ pay }) => pay());
  assert.deepEqual(bodiesOf(page.calls, "/checkout/orders"), []);
  await page.act(({ address }) => address.choose("12"));
  await page.act(() => first.answer(previewOf()));

  assert.equal(page.now.address.id, "12");
  assert.equal(amountOf(page), 1_090_000);
  assert.equal(page.now.isLoading, false);
  assert.equal(page.now.can.pay, true);
  await page.close();
});

test("a changed total opens the choices again only when the new amounts are there", async () => {
  const amounts = later();
  let isFirst = true;
  const page = await run({
    "POST /checkout/orders": refusal(409, "PRICE_CHANGED", "مبلغ سفارش تغییر کرده است."),
    "POST /checkout/preview": () => {
      if (!isFirst) return previewOf({ addressId: 12, finalAmount: 1_250_000 });
      isFirst = false;

      return amounts.value;
    },
  });

  await page.act(({ pay }) => pay());
  assert.deepEqual(page.now.can, { choose: false, pay: true });
  await page.act(({ address }) => address.choose("12"));
  assert.equal(page.now.address.id, "11");
  await page.act(() => amounts.answer(previewOf({ finalAmount: 1_200_000 })));
  assert.deepEqual(page.now.can, { choose: true, pay: true });
  assert.equal(amountOf(page), 1_200_000);
  await page.act(({ address }) => address.choose("12"));

  assert.equal(amountOf(page), 1_250_000);
  await page.close();
});

test("a placed order whose payment did not start keeps its choices", async () => {
  const page = await run({
    "GET /cart": emptyCart,
    "POST /checkout/orders": { id: 21 },
    "POST /payments/attempts": refusal(503, "SERVICE_UNAVAILABLE", "درگاه پاسخ نمی‌دهد."),
  });

  await page.act(({ pay }) => pay());
  await tryEveryChoice(page);
  assertFirstChoice(page);
  await page.act(({ pay }) => pay());

  assert.equal(page.now.unpaidOrderId, 21);
  assert.equal(bodiesOf(page.calls, "/checkout/orders").length, 1);
  assert.deepEqual(bodiesOf(page.calls, "/payments/attempts").map(({ orderId }) => orderId), [21, 21]);
  await page.close();
});

test("a payment that ended at the gateway is started anew for the same order", async () => {
  let first: unknown;
  const page = await run({
    "GET /cart": emptyCart,
    "POST /checkout/orders": { id: 22 },
    // The shop refuses the key of an attempt that has ended.
    "POST /payments/attempts": ({ body }: { body: { idempotencyKey: string } }) => {
      if (first === undefined) {
        first = body.idempotencyKey;

        return refusal(503, "SERVICE_UNAVAILABLE", "درگاه پاسخ نمی‌دهد.");
      }

      return first === body.idempotencyKey ? refusal(409, "CONFLICT", "درخواست با وضعیت فعلی سازگار نیست.") : { redirectUrl: "https://gateway.test/22" };
    },
  });

  await page.act(({ pay }) => pay());
  await page.act(({ pay }) => pay());

  assert.deepEqual(page.left, ["https://gateway.test/22"]);
  assert.equal(bodiesOf(page.calls, "/checkout/orders").length, 1);
  assert.deepEqual(bodiesOf(page.calls, "/payments/attempts").map(({ orderId }) => orderId), [22, 22, 22]);
  await page.close();
});

test("a refused order opens the choices again", async () => {
  const page = await run({
    "POST /checkout/orders": refusal(409, "CONFLICT", "درخواست با وضعیت فعلی سازگار نیست."),
    "POST /checkout/preview": previewOf({ addressId: 12, finalAmount: 1_090_000 }),
  });

  await page.act(({ pay }) => pay());
  assert.deepEqual(page.now.can, { choose: true, pay: true });
  await page.act(({ address }) => address.choose("12"));

  assert.equal(page.now.address.id, "12");
  assert.equal(amountOf(page), 1_090_000);
  await page.close();
});

test("a lost answer is asked for again with the same key, and another choice starts another order", async () => {
  const page = await run({
    "POST /checkout/orders": () => Promise.reject(new TypeError("fetch failed")),
    "POST /checkout/preview": previewOf({ addressId: 12 }),
  });

  await page.act(({ pay }) => pay());
  assert.deepEqual(page.now.notice, { text: "ارتباط با سرویس فروشگاه برقرار نشد.", tone: "danger" });
  assert.deepEqual(page.now.can, { choose: true, pay: true });
  await page.act(({ pay }) => pay());
  await page.act(({ address }) => address.choose("12"));
  await page.act(({ pay }) => pay());
  const keys = bodiesOf(page.calls, "/checkout/orders").map(({ idempotencyKey }) => idempotencyKey);

  assert.equal(keys.length, 3);
  assert.equal(keys[0], keys[1]);
  assert.notEqual(keys[1], keys[2]);
  await page.close();
});

test("a visitor who comes back from the gateway can pay the same order again", async () => {
  const page = await run({
    "GET /cart": emptyCart,
    "POST /checkout/orders": { id: 23 },
    "POST /payments/attempts": { redirectUrl: "https://gateway.test/23" },
  });

  await page.act(({ pay }) => pay());
  await page.act(comeBack);
  assert.equal(page.now.isPending, false);
  assert.equal(page.now.unpaidOrderId, 23);
  assert.deepEqual(page.now.can, { choose: false, pay: true });
  assert.deepEqual(page.now.notice, {
    text: "سفارش شما ثبت شده است. اگر هنوز پرداخت نکرده‌اید، دوباره پرداخت را بزنید یا از داشبورد پرداخت کنید.",
    tone: "warning",
  });
  await tryEveryChoice(page);
  assertFirstChoice(page);
  await page.act(({ pay }) => pay());

  assert.deepEqual(page.left, ["https://gateway.test/23", "https://gateway.test/23"]);
  assert.equal(page.now.isPending, true);
  assert.equal(bodiesOf(page.calls, "/checkout/orders").length, 1);
  await page.close();
});

test("a visitor who was on another page when the gateway opened can pay the same order after the way back", async () => {
  const order = later();
  const { hide, Kept, show } = keptPage();
  const page = await runFeature(() => useCheckoutPanel({ customer, initial: stateOf(), tell: () => {} }), {
    answers: {
      "GET /auth/me": me,
      "GET /cart": emptyCart,
      "POST /checkout/orders": () => order.value,
      "POST /payments/attempts": { redirectUrl: "https://gateway.test/27" },
    },
    cookie: "nexload_sid_set=1",
    within: ({ children }: { children: ReactNode }) => createElement(CartProvider, null, createElement(Kept, null, children)),
  });

  await page.act(({ pay }) => pay());
  await page.act(hide);
  await page.act(() => order.answer({ id: 27 }));
  assert.deepEqual(page.left, ["https://gateway.test/27"]);
  await page.act(comeBack);
  await page.act(show);

  assert.equal(page.now.isPending, false);
  assert.equal(page.now.unpaidOrderId, 27);
  assert.equal(page.now.notice?.tone, "warning");
  assert.deepEqual(page.now.can, { choose: false, pay: true });
  await page.close();
});

test("an order that cannot be paid now leads to its page and does not ask for another press", async () => {
  const page = await run({
    "GET /cart": emptyCart,
    "POST /checkout/orders": { id: 28 },
    "POST /payments/attempts": refusal(409, "CONFLICT", "درخواست با وضعیت فعلی سازگار نیست."),
  });

  await page.act(({ pay }) => pay());

  assert.equal(page.now.isPending, false);
  assert.equal(page.now.unpaidOrderId, 28);
  assert.deepEqual(page.now.notice, {
    text: "سفارش شما ثبت شده است، اما اکنون نمی‌توان آن را پرداخت کرد. وضعیت پرداخت را در داشبورد ببینید.",
    tone: "warning",
  });
  await page.close();
});

test("a page that comes back without a payment, or before its answer, stays as it was", async () => {
  const order = later();
  const page = await run({
    "POST /checkout/orders": () => order.value,
    "POST /payments/attempts": { redirectUrl: "https://gateway.test/24" },
  });

  await page.act(comeBack);
  assert.equal(page.now.notice, null);
  assert.deepEqual(page.now.can, { choose: true, pay: true });
  await page.act(({ pay }) => pay());
  await page.act(comeBack);
  assert.equal(page.now.isPending, true);
  assert.equal(page.now.unpaidOrderId, null);
  await page.act(() => order.answer({ id: 24 }));

  assert.deepEqual(page.left, ["https://gateway.test/24"]);
  await page.close();
});

test("emptying the field of an applied code takes the code off", async () => {
  const page = await run({
    "POST /checkout/preview": ({ body }: { body: { discountCode?: string } }) =>
      (body.discountCode ? previewOf({ finalAmount: 980_000, status: "applied" }) : previewOf()),
  });

  await page.act(({ discount }) => discount.setInput("OFF10"));
  await page.act(({ discount }) => discount.submit());
  await page.act(({ discount }) => discount.setInput(" "));
  await page.act(({ discount }) => discount.submit());

  assert.equal(amountOf(page), 1_080_000);
  assert.equal(page.now.discount.input, "");
  assert.deepEqual(page.told.at(-1), { title: "کد تخفیف حذف شد", tone: "info" });
  await page.close();
});

test("an empty field without an applied code asks for a code and sends nothing", async () => {
  const page = await run({});

  await page.act(({ discount }) => discount.submit());

  assert.deepEqual(page.told, [{ description: "کد تخفیف را وارد کنید.", title: "کد تخفیف نامعتبر است", tone: "danger" }]);
  assert.deepEqual(bodiesOf(page.calls, "/checkout/preview"), []);
  await page.close();
});

/** The order was placed, but its answer was lost: the shop has it, and the cart is empty. */
const lostOrder = {
  "GET /cart": emptyCart,
  "GET /orders": { items: [{ id: 7, status: "pending-payment" }] },
  "POST /checkout/preview": refusal(409, "CONFLICT", "درخواست با وضعیت فعلی سازگار نیست."),
};

test("another choice after a lost answer leads to the order that was placed", async () => {
  const page = await run({ ...lostOrder, "POST /checkout/orders": () => Promise.reject(new TypeError("fetch failed")) });

  await page.act(({ pay }) => pay());
  assert.equal(page.now.waitingOrderId, null);
  await page.act(({ address }) => address.choose("12"));

  assert.equal(page.now.waitingOrderId, 7);
  assert.equal(page.now.cart.items.length, 0);
  assert.equal(page.now.notice, null);
  // The cart of the shop is read again too, or the next add would count on top of the ordered goods.
  assert.deepEqual(page.calls.slice(-2).map(({ path }) => path), ["/orders?page=1&pageSize=10", "/cart"]);
  await page.close();
});

test("a code after a lost answer leads to the placed order too, and is not called wrong", async () => {
  const page = await run(lostOrder);

  await page.act(({ discount }) => discount.setInput("WELCOME"));
  await page.act(({ discount }) => discount.submit());

  assert.equal(page.now.waitingOrderId, 7);
  assert.deepEqual(page.told, []);
  await page.close();
});

test("a press to pay for a cart that became an order elsewhere leads to that order", async () => {
  const page = await run({ ...lostOrder, "POST /checkout/orders": refusal(409, "CONFLICT", "درخواست با وضعیت فعلی سازگار نیست.") });

  await page.act(({ pay }) => pay());

  assert.equal(page.now.waitingOrderId, 7);
  assert.equal(page.now.isPending, false);
  await page.close();
});

test("a cart that is empty for another reason leads to no order", async () => {
  const page = await run({ ...lostOrder, "GET /orders": { items: [{ id: 7, status: "paid" }] } });

  await page.act(({ address }) => address.choose("12"));

  assert.equal(page.now.cart.items.length, 0);
  assert.equal(page.now.waitingOrderId, null);
  await page.close();
});

test("the note for the courier goes with the order, without the spaces around it", async () => {
  const page = await run({ "POST /checkout/orders": refusal(409, "CONFLICT", "درخواست با وضعیت فعلی سازگار نیست.") });

  await page.act(({ pay }) => pay());
  await page.act(({ note }) => note.set("  زنگ را نزنید "));
  await page.act(({ pay }) => pay());
  await page.act(({ note }) => note.set("ن".repeat(600)));

  const [without, withNote] = bodiesOf(page.calls, "/checkout/orders");
  assert.equal(without !== undefined && "note" in without, false);
  assert.equal(withNote?.note, "زنگ را نزنید");
  // A press to pay after a change is another order than the one before.
  assert.notEqual(withNote.idempotencyKey, without?.idempotencyKey);
  assert.equal(page.now.note.input.length, page.now.note.maxLength);
  await page.close();
});

const added = { ...home, id: 13, label: "تازه" };

test("an address that was saved in the sheet is chosen at once, and the amounts are for it", async () => {
  const page = await run({
    "POST /checkout/preview": ({ body }: { body: { addressId: number } }) => ({ ...previewOf({ addressId: body.addressId, finalAmount: 1_300_000 }), addresses: [home, office, added] }),
  });

  await page.act(({ address }) => address.take(added));

  assert.deepEqual(bodiesOf(page.calls, "/checkout/preview"), [{ addressId: 13, shippingMethodId: 31 }]);
  assert.deepEqual([page.now.address.id, page.now.address.selected?.label, amountOf(page)], ["13", "تازه", 1_300_000]);
  await page.close();
});

test("a cart that changes on this page has its amounts read again, once and only then", async () => {
  const grown = { ...cart, items: [...cart.items, { id: 2, lineTotal: 50_000, quantity: 1, variant: { id: 8 } }], subtotal: 1_050_000 };
  const page = await runFeature(() => ({ checkout: useCheckoutPanel({ customer, initial: stateOf(), tell: () => {} }), shop: useCart() }), {
    answers: { "GET /auth/me": me, "GET /cart": cart, "POST /checkout/preview": previewOf({ finalAmount: 1_130_000 }), "PUT /cart/items/8": grown },
    cookie: "nexload_sid_set=1",
    within: CartProvider,
  });

  await page.act(({ shop }) => shop.refreshCart());
  assert.deepEqual(bodiesOf(page.calls, "/checkout/preview"), []);
  await page.act(({ shop }) => shop.addItem({ quantity: 1, variantId: 8 } as never));

  assert.deepEqual(bodiesOf(page.calls, "/checkout/preview"), [{ addressId: 11, shippingMethodId: 31 }]);
  assert.equal(page.now.checkout.preview?.finalAmount, 1_130_000);
  await page.close();
});

const pickup = { ...post, id: 33, price: 0, provider: "pickup", title: "تحویل حضوری" };

test("a pickup is ordered without an address, also by a customer who has none", async () => {
  const start = previewOf({ methods: [pickup], shippingId: null });
  const page = await run(
    {
      "GET /cart": emptyCart,
      "POST /checkout/orders": { id: 21 },
      "POST /checkout/preview": { ...previewOf({ finalAmount: 1_000_000, methods: [pickup], shippingId: 33 }), addresses: [], selectedAddressId: null },
      "POST /payments/attempts": { redirectUrl: "https://gateway.test/21" },
    },
    { ...stateOf(start), addresses: [], addressId: "", preview: { ...start, addresses: [], selectedAddressId: null }, shippingMethodId: "" } as unknown as CheckoutState,
  );

  // Nobody chose the pickup for the customer.
  assert.equal(page.now.shipping.isPickup, false);
  await page.act(({ pay }) => pay());
  assert.deepEqual(page.told.map(({ title }) => title), ["لطفاً پیش از پرداخت، آدرس تحویل را ثبت یا انتخاب کنید."]);
  assert.deepEqual(bodiesOf(page.calls, "/checkout/orders"), []);
  await page.act(({ shipping }) => shipping.choose("33"));
  assert.equal(page.now.shipping.isPickup, true);
  assert.deepEqual(bodiesOf(page.calls, "/checkout/preview"), [{ shippingMethodId: 33 }]);
  await page.act(({ pay }) => pay());

  const [order] = bodiesOf(page.calls, "/checkout/orders");

  assert.deepEqual({ ...order, idempotencyKey: "" }, { expectedTotal: 1_000_000, idempotencyKey: "", shippingMethodId: 33 });
  await page.close();
});

test("an address that only a pickup serves is one that the shop does not reach", async () => {
  const page = await run({}, stateOf(previewOf({ methods: [pickup], shippingId: null })));

  assert.equal(page.now.shipping.problem, "به این آدرس ارسال نداریم؛ آدرس دیگری انتخاب کنید.");
  await page.close();
  const reached = await run({});

  assert.equal(reached.now.shipping.problem, null);
  await reached.close();
});

test("the way to the payment step is open for a member with a name and an address, and back again", async () => {
  const page = await run({});

  assert.equal(page.now.step.now, "details");
  await page.act(({ step }) => step.proceed());
  assert.equal(page.now.step.now, "payment");
  assert.deepEqual(paths(page.calls), ["GET /auth/me"]);
  await page.act(({ step }) => step.edit());

  assert.equal(page.now.step.now, "details");
  assert.deepEqual(page.told, []);
  await page.close();
});

const nameless: CheckoutCustomer = { ...customer, name: null };

test("a member without a name gives it at the checkout, and it is saved in the profile", async () => {
  const page = await run({ "PATCH /customers/profile": { customerId: 3, fullName: "علی رضایی" } }, stateOf(), { of: nameless });

  await page.act(({ recipient }) => recipient.setInput("علی"));
  await page.act(({ step }) => step.proceed());
  assert.equal(page.now.step.now, "details");
  assert.deepEqual(page.told, [{ title: "لطفاً نام و نام خانوادگی تحویل‌گیرنده را وارد کنید.", tone: "warning" }]);
  await page.act(({ recipient }) => recipient.setInput("علی رضایی"));
  await page.act(({ step }) => step.proceed());

  assert.deepEqual(bodiesOf(page.calls, "/customers/profile"), [{ firstName: "علی", lastName: "رضایی" }]);
  assert.deepEqual([page.now.step.now, page.now.recipient.name], ["payment", "علی رضایی"]);
  await page.close();
});

test("a name that could not be saved stays in its field, and the step stays", async () => {
  const page = await run({ "PATCH /customers/profile": refusal(503, "SERVICE_UNAVAILABLE", "بعداً تلاش کنید.") }, stateOf(), { of: nameless });

  await page.act(({ recipient }) => recipient.setInput("علی رضایی"));
  await page.act(({ step }) => step.proceed());

  assert.deepEqual([page.now.step.now, page.now.recipient.name, page.now.recipient.input], ["details", null, "علی رضایی"]);
  assert.deepEqual(page.told, [{ title: "ذخیره نام تحویل‌گیرنده ناموفق بود.", tone: "danger" }]);
  await page.close();
});

const withoutAddress = (preview = previewOf({ methods: [], shippingId: null })) =>
  ({ ...stateOf(preview), addresses: [], addressId: "", preview: { ...preview, addresses: [], selectedAddressId: null } }) as unknown as CheckoutState;

test("without an address nobody reaches the payment step", async () => {
  const page = await run({}, withoutAddress());

  assert.equal(page.now.shipping.problem, "برای دیدن روش ارسال، ابتدا آدرس تحویل خود را ثبت کنید.");
  await page.act(({ step }) => step.proceed());

  assert.equal(page.now.step.now, "details");
  assert.deepEqual(page.told, [{ title: "لطفاً یک آدرس تحویل انتخاب یا ثبت کنید.", tone: "warning" }]);
  await page.close();
});

test("an address without a point is told apart from one that is too far", async () => {
  const preview = { ...previewOf({ methods: [], shippingId: null }), needsAddressPoint: true };
  const page = await run({}, stateOf(preview));

  assert.match(page.now.shipping.problem ?? "", /نقطه‌ای روی نقشه ندارد/);
  await page.close();
});

test("a session that ended asks to sign in at each step, and the sign-in leads to the payment step without paying", async () => {
  const page = await run({ "GET /auth/me": signedOut });

  await page.act(({ step }) => step.proceed());
  await page.act(({ pay }) => pay());
  assert.deepEqual(page.gates.map(({ reason }) => reason), [
    "نشست کاربری شما منقضی شده است. برای ورود به مرحله پرداخت لطفاً دوباره وارد شوید.",
    "اعتبار نشست شما منقضی شده است. پس از ورود مجدد، دقیقاً در همین مرحله پرداخت ادامه می‌دهید.",
  ]);
  assert.equal(page.now.step.now, "details");
  await page.act(() => page.gates[1]?.onSignedIn?.());

  assert.equal(page.now.step.now, "payment");
  assert.equal(page.told[0]?.title, "نشست کاربری تمدید شد");
  assert.deepEqual(bodiesOf(page.calls, "/checkout/orders"), []);
  await page.close();
});

test("a shop that does not answer about the session changes nothing", async () => {
  const page = await run({ "GET /auth/me": refusal(503, "SERVICE_UNAVAILABLE", "بعداً تلاش کنید.") });

  await page.act(({ pay }) => pay());

  assert.deepEqual(page.gates, []);
  assert.equal(page.told[0]?.tone, "danger");
  assert.deepEqual(bodiesOf(page.calls, "/checkout/orders"), []);
  await page.close();
});

test("choices rest while the session is checked, so the order is the one that was confirmed", async () => {
  const session = later();
  const page = await run({
    "GET /auth/me": () => session.value,
    "GET /cart": emptyCart,
    "POST /checkout/orders": { id: 30 },
    "POST /payments/attempts": { redirectUrl: "https://gateway.test/30" },
  });

  await page.act(({ pay }) => pay());
  assert.deepEqual([page.now.isChecking, page.now.can.choose], [true, false]);
  await tryEveryChoice(page);
  assertFirstChoice(page);
  await page.act(({ pay }) => pay());
  await page.act(() => session.answer(me));

  assert.deepEqual(bodiesOf(page.calls, "/checkout/orders").map(({ addressId }) => addressId), [11]);
  await page.close();
});

const draft = { appliedCode: "OFF10", codeInput: "OFF10", memberId: "3", note: "زنگ نزنید", recipientName: "", shippingMethodId: "31", step: "payment" };

test("a reload finds the step, the note and the applied code again", async () => {
  const page = await run({ "POST /checkout/preview": previewOf({ finalAmount: 980_000, status: "applied" }) }, stateOf(), { draft });

  assert.deepEqual([page.now.step.now, page.now.note.input, page.now.discount.input, amountOf(page)], ["payment", "زنگ نزنید", "OFF10", 980_000]);
  assert.deepEqual(bodiesOf(page.calls, "/checkout/preview"), [{ addressId: 11, discountCode: "OFF10", shippingMethodId: 31 }]);
  await page.close();
});

test("nobody sees the draft of another member", async () => {
  const page = await run({}, stateOf(), { draft: { ...draft, memberId: "4" } });

  assert.deepEqual([page.now.step.now, page.now.note.input, page.now.discount.input], ["details", "", ""]);
  await page.close();
});

test("the draft is kept while it is written, and gone with the order", async () => {
  const page = await run({ "POST /checkout/orders": { id: 31 }, "POST /payments/attempts": { redirectUrl: "https://gateway.test/31" } });
  const kept = () => JSON.parse(window.sessionStorage.getItem("checkout-draft") ?? "null") as null | { note: string };

  await page.act(({ note }) => note.set("زنگ نزنید"));
  assert.equal(kept()?.note, "زنگ نزنید");
  await page.act(({ pay }) => pay());

  assert.equal(kept(), null);
  await page.close();
});
