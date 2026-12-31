import assert from "node:assert/strict";
import test from "node:test";

import { runLook } from "@test/run-look";

import { CartProvider } from "@/modules/carts/features";
import { OverlayProvider } from "@/shared/ui";

import type { SoldProduct } from "./awaited.types";

import { ProductDetails } from "./_product-details.comp.client";

const variant = { active: true, id: 21, price: 100_000, pricingTiers: [], sale: null, sku: "S-21", stockQuantity: 4, title: "یک کیلو" };
const product = {
  asOf: new Date().toISOString(),
  brand: { slug: "golestan", title: "گلستان" },
  categories: [{ id: 1, slug: "rice", title: "برنج و غلات" }],
  gallery: [],
  id: 7,
  image: null,
  slug: "rice",
  title: "برنج هاشمی",
  variants: [variant, { ...variant, id: 22, price: 280_000, stockQuantity: 0, title: "سه کیلو" }],
} as unknown as SoldProduct;

test("the page of a product shows its facts and models, and the button turns into the counter", async () => {
  const look = await runLook(
    <CartProvider><OverlayProvider><ProductDetails description={<p>خوش‌عطر</p>} product={product} /></OverlayProvider></CartProvider>,
    {
      answers: {
        "PUT /cart/items/21": {
          id: "c1",
          items: [{ id: 301, lineTotal: 100_000, product: { id: 7, image: null, slug: "rice", title: "برنج هاشمی" }, quantity: 1, unitPrice: 100_000, variant: { id: 21, title: "یک کیلو" } }],
          subtotal: 100_000,
        },
      },
    },
  );

  assert.equal(document.querySelector("h1")?.textContent, "برنج هاشمی");
  assert.match(look.text(), /برند: گلستان.*موجود \(۴ عدد\).*خوش‌عطر.*انتخاب وزن \/ مقدار/);
  assert.equal(look.button("سه کیلو").disabled, true);
  await look.press("افزودن به سبد خرید");

  assert.doesNotMatch(look.text(), /افزودن به سبد خرید/);
  assert.equal(document.querySelector('[aria-label="تعداد برنج هاشمی"]') !== null, true);
  await look.close();
});
