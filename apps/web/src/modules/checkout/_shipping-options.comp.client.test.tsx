import assert from "node:assert/strict";
import test from "node:test";

import { renderToStaticMarkup } from "react-dom/server";

import { radioInputs } from "@/shared/lib";

import { CheckoutShippingOptions } from "./_shipping-options.comp.client";

// Literal fixture: a method as the checkout preview offers it.
const method = {
  deliveryEstimate: "۳ تا ۵ روز کاری",
  description: null,
  id: 41,
  paymentMode: "prepaid" as const,
  price: 0,
  title: "پیک",
};

function render(paymentMode: "pay-on-delivery" | "prepaid", price: number) {
  return renderToStaticMarkup(
    <CheckoutShippingOptions
      methods={[{ ...method, paymentMode, price }]}
      onAddAddress={() => {}}
      onChange={() => {}}
      value="41"
    />,
  );
}

// The tile shares the wording of the checkout summary and the order breakdown.
test("a pay-on-delivery method is paid on delivery, not free", () => {
  const html = render("pay-on-delivery", 0);

  assert.ok(html.includes("پرداخت هنگام تحویل"));
  assert.ok(!html.includes("رایگان"));
  assert.ok(!html.includes("پس‌کرایه"));
});

test("the methods of an order that is already placed cannot be changed", () => {
  const html = renderToStaticMarkup(
    <CheckoutShippingOptions isDisabled methods={[method]} onAddAddress={() => {}} onChange={() => {}} value="41" />,
  );

  assert.ok(radioInputs(html).length > 0);
  assert.ok(radioInputs(html).every((input) => /\sdisabled/.test(input)));
});

test("a prepaid method of zero is free", () => {
  const html = render("prepaid", 0);

  assert.ok(html.includes("رایگان"));
  assert.ok(!html.includes("پرداخت هنگام تحویل"));
});

test("an address out of reach leads to another one, and a pickup stays on offer", () => {
  const html = renderToStaticMarkup(
    <CheckoutShippingOptions
      isUnreachable
      methods={[{ ...method, provider: "pickup", title: "تحویل حضوری" }]}
      onAddAddress={() => {}}
      onChange={() => {}}
      value=""
    />,
  );

  assert.ok(html.includes("به این نشانی ارسال نداریم"));
  assert.ok(html.includes("ثبت نشانی دیگر"));
  assert.equal(radioInputs(html).length, 1);
});

test("an address without a point is told to set one, not that the shop does not come", () => {
  const html = renderToStaticMarkup(
    <CheckoutShippingOptions isUnreachable methods={[]} needsPoint onAddAddress={() => {}} onChange={() => {}} value="" />,
  );

  assert.ok(html.includes("محل این نشانی روی نقشه مشخص نیست"));
  assert.ok(!html.includes("به این نشانی ارسال نداریم"));
  assert.ok(html.includes('href="/profile/addresses"'));
});
