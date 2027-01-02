import assert from "node:assert/strict";
import test from "node:test";

import { runLook } from "@test/run-look";
import { type ComponentProps } from "react";
import { renderToStaticMarkup } from "react-dom/server";

import { CartProvider } from "@/modules/carts/features";
import { OverlayProvider } from "@/shared/ui";

import type { CheckoutState } from "./_state.types";

import { CheckoutPanel } from "./panel.comp.client";

// Literal fixtures with only the fields the panel renders; the cast stands in for the full contract output.
function state(options: {
  methods: Array<{
    id: number;
    paymentMode: "pay-on-delivery" | "prepaid";
    price: number;
  }>;
  shippingAmount: number;
  shippingMethodId: string;
}): CheckoutState {
  const address = {
    addressLine: "خیابان یک",
    city: "تهران",
    id: 11,
    isDefault: true,
    label: "خانه",
    position: null,
  };

  return {
    addressId: "11",
    addresses: [address],
    cart: {
      items: [
        {
          id: 1,
          lineTotal: 1_000_000,
          product: { image: null, title: "کالا" },
          quantity: 1,
          variant: { title: "پیش‌فرض" },
        },
      ],
    },
    preview: {
      addresses: [address],
      availableShippingMethods: options.methods.map((method) => ({
        deliveryEstimate: "۲ روز",
        description: null,
        title: "پیک",
        ...method,
      })),
      discountAmount: 0,
      finalAmount: 1_000_000 + options.shippingAmount,
      needsAddressPoint: false,
      selectedShippingMethodId: options.shippingMethodId === "" ? null : Number(options.shippingMethodId),
      shippingAmount: options.shippingAmount,
      subtotal: 1_000_000,
      taxAmount: 0,
      taxIncludedInPrices: false,
    },
    previewFailure: null,
    shippingMethodId: options.shippingMethodId,
    waitingOrderId: null,
  } as unknown as CheckoutState;
}

const customer = { id: "3", name: "علی رضایی", phone: "+989121234567" };

function render(initial: CheckoutState, of: ComponentProps<typeof CheckoutPanel>["customer"] = customer): string {
  return renderToStaticMarkup(
    <OverlayProvider>
      <CartProvider>
        <CheckoutPanel customer={of} initial={initial} mapKey={null} />
      </CartProvider>
    </OverlayProvider>,
  );
}

const unreachable = state({ methods: [], shippingAmount: 0, shippingMethodId: "" });
const prepaid = state({ methods: [{ id: 31, paymentMode: "prepaid", price: 80_000 }], shippingAmount: 80_000, shippingMethodId: "31" });

test("the first step shows the receiver, the chosen address, the courier and the summary", () => {
  const html = render(prepaid);

  for (const text of ["اطلاعات کاربر", "علی رضایی", "انتخاب یا ثبت آدرس", "خانه — تهران", "انتخاب روش ارسال", "توضیحات اضافه سفارش", "خلاصه سفارش", "ادامه به مرحله پرداخت"]) {
    assert.ok(html.includes(text), text);
  }
  assert.equal([...html.matchAll(/aria-pressed="true"/g)].length, 2);
  assert.ok(!html.includes("پرداخت و ثبت سفارش"));
});

test("a member without a name gets a field for it", () => {
  const field = /name="checkout-recipient-name"/;

  assert.match(render(prepaid, { ...customer, name: null }), field);
  assert.doesNotMatch(render(prepaid), field);
});

test("no courier for the address is said in the place of the ways of sending, and the cost is not called free", () => {
  const html = render(unreachable);

  assert.ok(html.includes("به این آدرس ارسال نداریم؛ آدرس دیگری انتخاب کنید."));
  assert.ok(!html.includes("رایگان"));
});

test("a cost that is paid at the door is not called free", () => {
  const html = render(state({ methods: [{ id: 32, paymentMode: "pay-on-delivery", price: 80_000 }], shippingAmount: 0, shippingMethodId: "32" }));

  assert.equal([...html.matchAll(/پرداخت هنگام تحویل/g)].length, 2);
  assert.ok(!html.includes("رایگان"));
});

test("a tax on top of the prices has a row, or the amounts would not add up", () => {
  const taxed = (taxIncludedInPrices: boolean) =>
    render({ ...prepaid, preview: { ...prepaid.preview, taxAmount: 90_000, taxIncludedInPrices } } as CheckoutState);

  assert.ok(taxed(false).includes("مالیات بر ارزش افزوده"));
  assert.ok(!taxed(true).includes("مالیات بر ارزش افزوده"));
});

test("a conflicting first preview explains itself and links back to the cart", () => {
  const html = render({
    ...unreachable,
    addressId: "",
    addresses: [],
    preview: null,
    previewFailure: { kind: "conflict", message: "درخواست با وضعیت فعلی سازگار نیست." },
  });

  assert.ok(html.includes("درخواست با وضعیت فعلی سازگار نیست."));
  assert.match(html, /<a[^>]*href="\/cart"[^>]*>[\s\S]*بازگشت به سبد خرید/);
});

test("a cart that became an order leads to the dashboard and not to an empty cart", () => {
  const html = render({ ...unreachable, cart: { ...unreachable.cart, items: [] }, waitingOrderId: 42 });

  assert.match(html, /سفارش شما ثبت شده است/);
  assert.match(html, /href="\/profile\?tab=orders&amp;order=42"/);
  assert.doesNotMatch(html, /سبد خرید شما خالی است/);
});

test("a retry shows its skeleton at once, in the place of what was read", async () => {
  // The shop never answers, so the checkout stays on its way.
  const never = () => new Promise(() => {});
  const look = await runLook(
    <OverlayProvider>
      <CartProvider>
        <CheckoutPanel customer={customer} initial={{ ...prepaid, preview: null, previewFailure: { kind: "failed", message: "خوانده نشد." } }} mapKey={null} />
      </CartProvider>
    </OverlayProvider>,
    { answers: { "GET /auth/me": never, "GET /cart": never, "POST /checkout/preview": never }, cookie: "nexload_sid_set=1" },
  );

  await look.press("تلاش دوباره");
  const skeleton = document.querySelector("[role=status][aria-busy=true]");

  assert.ok(skeleton);
  assert.doesNotMatch(skeleton.className, /skeleton-delay/u);
  await look.close();
});
