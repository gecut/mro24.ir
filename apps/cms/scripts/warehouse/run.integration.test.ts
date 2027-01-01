import type { Payload } from "payload";

import assert from "node:assert/strict";
import test from "node:test";

import { createFixtureCustomer, createFixtureOrder } from "../../test/commerce-fixtures";
import { withEmptyShop } from "../../test/empty-shop";
import { integrationPayload } from "../../test/integration";
import { storefrontMessages } from "../../test/storefront-fixtures";
import { type FixtureRow, PRIVATE_PRICE, warehouseFile } from "./workbook-fixture";

const TIMEOUT = 120_000;
const neighbour = await integrationPayload();

const dryRun = { exportedAt: null, publish: false, write: false, };
const write = { ...dryRun, write: true, };

const milk: FixtureRow = { barcode: "2000000000015", name: "کاله شیر ۱ لیتری", price: "500000", sku: "1", stock: "5", };
const goods: FixtureRow[] = [
  milk,
  { name: "کاله شیر ۱ لیتری", sku: "2", stock: "-4", },
  { name: "کنت", group: "دخانیات", sku: "3", stock: "9", },
  { name: "پنیر فله", sku: "4", stock: "9", unit: "کیلو", },
  { name: "دوغ لیوانی", price: "0", sku: "5", stock: "9", },
];

async function shopOf(payload: Payload) {
  const [{ docs: products }, { docs: variants }, { docs: links }] = await Promise.all([
    payload.find({ collection: "products", depth: 0, overrideAccess: true, pagination: false, sort: "id", }),
    payload.find({ collection: "product-variants", depth: 0, overrideAccess: true, pagination: false, sort: "id", }),
    payload.find({ collection: "product-categories", depth: 1, overrideAccess: true, pagination: false, sort: "id", }),
  ]);

  return variants.map((variant) => {
    const product = products.find(({ id }) => id === variant.product);
    const link = links.find(({ product: of }) => (typeof of === "number" ? of : of.id) === product?.id);

    return {
      active: variant.active,
      barcodes: variant.barcodes,
      category: typeof link?.category === "object" ? link.category.title : null,
      price: variant.price,
      productId: product?.id ?? 0,
      sku: variant.sku,
      slug: product?.slug,
      status: product?.status,
      stock: variant.stockQuantity,
      title: product?.title,
      variantId: variant.id,
      variantTitle: variant.title,
    };
  });
}

if (!neighbour) {
  test.skip("TEST_DATABASE_URL is not set", () => {});
} else {
  test("an import makes drafts, a second one changes nothing, and staff keep what they wrote", { timeout: TIMEOUT, }, async (t) => {
    const { runImport } = await import("./run");
    const messages = await storefrontMessages(t);

    await withEmptyShop(neighbour, async (payload) => {
      const dry = await runImport(payload, warehouseFile(goods), dryRun);

      assert.equal(dry.result, null);
      assert.deepEqual(await shopOf(payload), []);
      assert.ok(!dry.report.includes(PRIVATE_PRICE) && !dry.report.includes(String(Number(PRIVATE_PRICE) / 10)));

      const first = await runImport(payload, warehouseFile(goods), write);

      assert.deepEqual(first.counts, dry.counts);
      assert.deepEqual(first.result, { categories: 9, created: 5, published: 0, stockChanged: 0, updated: 0, });
      const [one, two, three, four, five] = await shopOf(payload);

      assert.ok(one && two && three && four && five);
      assert.deepEqual({ ...one, productId: 0, variantId: 0, }, {
        active: true, barcodes: ["2000000000015"], category: "لبنیات", price: 50_000, productId: 0, sku: "1", slug: "کاله-شیر-1-لیتری",
        status: "draft", stock: 5, title: "کاله شیر ۱ لیتری", variantId: 0, variantTitle: "۱ لیتر",
      });
      assert.deepEqual([two.slug, two.stock], ["کاله-شیر-1-لیتری-2", 0], "a repeated name gets its own link, and no stock lies below zero");
      assert.deepEqual([three.category, three.status], [null, "draft"]);
      assert.deepEqual([five.price, five.active], [0, false], "a model without a price is off");

      const second = await runImport(payload, warehouseFile(goods), write);

      assert.deepEqual(second.result, { categories: 0, created: 0, published: 0, stockChanged: 0, updated: 0, });
      assert.deepEqual(await shopOf(payload), [one, two, three, four, five]);

      // Staff rename and publish the milk, and the shop sells one.
      await payload.update({ collection: "products", data: { status: "published", title: "شیر پرچرب کاله", }, id: one.productId, overrideAccess: true, });
      await payload.update({ collection: "product-variants", data: { stockQuantity: 4, }, id: one.variantId, overrideAccess: true, });
      const { revalidator } = await import("@/modules/integration");

      await revalidator.flush();
      messages.length = 0;
      const third = await runImport(payload, warehouseFile([
        { ...milk, barcode: "6260010507720", price: "620000", stock: "50", },
        { ...goods[4], price: "90000", sku: "5", },
      ]), write);
      const [changed, , , , repaired] = await shopOf(payload);

      assert.deepEqual(third.result, { categories: 0, created: 0, published: 0, stockChanged: 0, updated: 2, });
      assert.deepEqual(
        changed,
        { ...one, barcodes: ["6260010507720"], price: 62_000, status: "published", stock: 4, title: "شیر پرچرب کاله", },
        "without --sync-stock the shop keeps its own number",
      );
      assert.deepEqual([repaired?.price, repaired?.active], [9_000, true], "a good price switches the model on");
      assert.match(third.report, /در فایل نیست: بدون تغییر می‌ماند \(۳\)/u);
      assert.deepEqual(messages, [[
        "products", "product-prices", "product-stock", `product-id:${one.productId}`, `product-card:${one.productId}`,
      ]], "one message, and none for a draft");
    });
  });

  test("a bad price or one below the sale never replaces the price of the shop", { timeout: TIMEOUT, }, async () => {
    const { runImport } = await import("./run");

    await withEmptyShop(neighbour, async (payload) => {
      await runImport(payload, warehouseFile([milk, { ...milk, sku: "2", }]), write);
      const [, second] = await shopOf(payload);

      assert.ok(second);
      await payload.update({ collection: "product-variants", data: { saleFrom: "2026-01-01T00:00:00.000Z", salePrice: 45_000, saleUntil: "2099-01-01T00:00:00.000Z", }, id: second.variantId, overrideAccess: true, });
      const { report, result } = await runImport(payload, warehouseFile([{ ...milk, price: "10", }, { ...milk, price: "450000", sku: "2", }]), write);

      assert.equal(result?.updated, 0);
      assert.deepEqual((await shopOf(payload)).map(({ active, price }) => [active, price]), [[true, 50_000], [true, 50_000]]);
      assert.match(report, /قیمت حراج بیشتر نیست: قیمت عوض نمی‌شود \(۱\)/u);
    });
  });

  test("a synced stock takes off the units of open orders, and publishing leaves out what needs a person", { timeout: TIMEOUT, }, async () => {
    const { runImport } = await import("./run");

    await withEmptyShop(neighbour, async (payload) => {
      const { result } = await runImport(payload, warehouseFile(goods), { ...write, publish: true, });

      assert.equal(result?.published, 1, "no stock, no category, sold by weight or no price: none of them");
      const [one] = await shopOf(payload);

      assert.equal(one?.status, "published");
      const variant = await payload.findByID({ collection: "product-variants", depth: 0, id: one.variantId, overrideAccess: true, });

      await createFixtureOrder(payload, { customer: await createFixtureCustomer(payload), items: [{ quantity: 2, variant, }], });
      const synced = await runImport(payload, warehouseFile([{ ...milk, stock: "12", }]), { ...write, exportedAt: new Date(), });

      assert.equal(synced.result?.stockChanged, 1);
      assert.equal((await shopOf(payload))[0]?.stock, 10);
    });
  });

  test("a code that stands in the file twice stops the run before it writes", { timeout: TIMEOUT, }, async () => {
    const { runImport } = await import("./run");

    await withEmptyShop(neighbour, async (payload) => {
      await assert.rejects(runImport(payload, warehouseFile([milk, milk]), write), /stands in the file 2 times/u);
      assert.deepEqual(await shopOf(payload), []);
    });
  });
}
