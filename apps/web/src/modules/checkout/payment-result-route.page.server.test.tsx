import assert from "node:assert/strict";
import test from "node:test";

import { renderToStaticMarkup } from "react-dom/server";

type ModuleMocker = {
  module: (specifier: string, factory: () => Record<string, unknown>) => void;
};

// "bun:test" is loaded through a variable so the web tsconfig needs no Bun types.
const bunTestSpecifier = "bun:test";
const { mock } = (await import(bunTestSpecifier)) as { mock: ModuleMocker };

// The page confirms a success with the server session; the tests inject what the shop has stored instead.
mock.module("server-only", () => ({}));

const warnings: { event: unknown; message: string }[] = [];

// Bun shares module mocks across test files, so the server door keeps its real exports; only the warn log is
// replaced, to count it.
const realServer = await import("@/shared/lib/server");

mock.module("@/shared/lib/server", () => ({
  ...realServer,
  logWebWarn: (fields: { event: unknown }, _error: unknown, message: string) => {
    warnings.push({ event: fields.event, message });
  },
}));

const { PaymentResult } = await import("./payment-result-route.page.server");

type LoadPayment = NonNullable<Parameters<typeof PaymentResult>[0]["loadPayment"]>;

const stored = { canPay: false, number: "MO-1042", paid: true };
const unpaid = { canPay: true, number: "MO-1042", paid: false };
const successTitle = "سفارش شما با شماره MO-1042 با موفقیت ثبت گردید";
const pendingTitle = "پرداخت در حال بررسی است";
const unknownTitle = "نتیجه پرداخت مشخص نشد";
const retry = /<button[^>]*>.*پرداخت دوباره/su;

const render = async (query: Record<string, string>, loadPayment: LoadPayment = async () => stored) =>
  renderToStaticMarkup(await PaymentResult({ loadPayment, searchParams: Promise.resolve(query) }));

test("a paid order shows the card of the demo with its number and the two ways on", async () => {
  const html = await render({ orderId: "42", outcome: "succeeded" });

  for (const text of ["سفارش ثبت شد", successTitle, "«سفارشات انجام شده»"]) assert.ok(html.includes(text), text);
  assert.match(html, /href="\/profile"[^>]*>مشاهده در داشبورد/);
  assert.match(html, /href="\/shop"[^>]*>بازگشت به فروشگاه/);
  assert.match(html, /role="status"/);
  assert.doesNotMatch(html, retry);
});

test("a payment that failed says so as an alert and offers to pay the same order again", async () => {
  for (const [outcome, title] of [["cancelled", "پرداخت انجام نشد"], ["failed", "پرداخت تأیید نشد"], ["rejected", "پرداخت ثبت نشد"]] as const) {
    const html = await render({ orderId: "42", outcome }, async () => unpaid);

    assert.ok(html.includes(`>${title}</h2>`), title);
    assert.match(html, /role="alert"/);
    assert.match(html, retry);
    assert.match(html, /href="\/profile\?tab=orders&amp;order=42"/);
  }
});

test("nothing can be paid again when the order takes no payment, or the shop does not know it", async () => {
  for (const answer of [{ ...unpaid, canPay: false }, null]) {
    assert.doesNotMatch(await render({ orderId: "42", outcome: "failed" }, async () => answer), retry);
  }
});

test("a failed payment of an order that another payment has paid is a success", async () => {
  for (const outcome of ["cancelled", "failed"]) assert.ok((await render({ orderId: "42", outcome })).includes(successTitle));
});

test("an address that says succeeded shows no success when the shop does not know the payment", async () => {
  const queries: Record<string, string>[] = [{ orderId: "42", outcome: "succeeded" }, { outcome: "succeeded" }];

  for (const query of queries) {
    const html = await render(query, async () => null);

    assert.ok(html.includes(`>${unknownTitle}</h2>`));
    assert.ok(!html.includes("سفارش ثبت شد"));
  }
});

test("an order that is not paid shows its payment as pending, and nobody is asked to pay twice", async () => {
  for (const [outcome, title] of [["succeeded", pendingTitle], ["pending", pendingTitle], ["error", unknownTitle]] as const) {
    const html = await render({ orderId: "42", outcome }, async () => unpaid);

    assert.ok(html.includes(`>${title}</h2>`));
    assert.doesNotMatch(html, retry);
  }
});

test("a payment that cannot be read is pending or as failed as before, and warns once", async () => {
  for (const [outcome, title] of [["succeeded", pendingTitle], ["failed", "پرداخت تأیید نشد"]] as const) {
    for (const failure of [new Error("ECONNRESET"), { code: "INTERNAL_SERVER_ERROR" }]) {
      warnings.length = 0;
      const html = await render({ orderId: "42", outcome }, async () => {
        throw failure;
      });

      assert.ok(html.includes(`>${title}</h2>`));
      assert.doesNotMatch(html, retry);
      assert.deepEqual(warnings.map(({ event }) => event), ["payment.result_confirmation.failed"]);
    }
  }
});
