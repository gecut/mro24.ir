import type { Payload } from "payload";

import assert from "node:assert/strict";
import test, { after } from "node:test";

import { createLocalReq } from "payload";

import type { ProductVariant } from "../../generated/payload-types";

import { createFixtureVariant } from "../../../test/commerce-fixtures";
import { integrationPayload } from "../../../test/integration";

const payload = await integrationPayload();

if (!payload) {
  test.skip("TEST_DATABASE_URL is not set", () => {});
} else {
  const database: Payload = payload;
  const context = { skipRevalidate: true };
  const now = new Date();
  const at = (minutes: number) => new Date(now.getTime() + minutes * 60_000).toISOString();
  const { loadBestSellers, loadOffers, loadSuggestions } = await import("./_product-picks.service");
  const made: number[] = [];
  const productOf = ({ product }: ProductVariant) => (typeof product === "number" ? product : product.id);

  /** The highest scores of the shop, so that rows of other tests never push these off the short lists. */
  let score = 1_000_000_000;

  const product = async (
    input: Partial<Parameters<typeof createFixtureVariant>[1]> = {},
    { inCategory, isPublished = true }: { inCategory?: number; isPublished?: boolean } = {},
  ) => {
    score -= 1;
    const id = productOf(await createFixtureVariant(database, {
      product: { salesScore: score },
      published: isPublished,
      stockQuantity: 3,
      ...input,
    }));

    made.push(id);
    if (inCategory !== undefined) {
      await database.create({ collection: "product-categories", context, data: { category: inCategory, product: id }, overrideAccess: true });
    }

    return id;
  };
  const category = async (active = true) => (await database.create({
    collection: "categories",
    context,
    data: { active, slug: `picks-${crypto.randomUUID()}`, slugLock: false, title: "دسته" },
    overrideAccess: true,
  })).id;
  const req = () => createLocalReq({ context }, database);
  const ids = (cards: { id: number | string }[]) => cards.map(({ id }) => id);
  const mine = (cards: { id: number | string }[]) => ids(cards).filter((id) => made.includes(Number(id)));

  // Other tests count what the shop sells, so nothing of this file stays on sale.
  after(async () => {
    for (const id of made) {
      await database.update({ collection: "products", context, data: { status: "draft" }, id, overrideAccess: true });
    }
  });

  test("suggestions share an active category with the cart, are published and in stock, and are not in the cart", async () => {
    const [shared, other, closed] = [await category(), await category(), await category(false)];
    const inCart = await product({}, { inCategory: shared });
    const first = await product({}, { inCategory: shared });
    const second = await product({}, { inCategory: shared });

    await product({}, { inCategory: other });
    await product({ stockQuantity: 0 }, { inCategory: shared });
    await product({}, { inCategory: shared, isPublished: false });
    await database.create({ collection: "product-categories", context, data: { category: closed, product: inCart }, overrideAccess: true });
    await product({}, { inCategory: closed });

    assert.deepEqual(ids(await loadSuggestions(await req(), [inCart], now)), [first, second]);
    assert.deepEqual(ids(await loadSuggestions(await req(), [inCart, first], now)), [second]);
  });

  test("a cart line that is no longer sold still brings suggestions, and an unknown one brings none", async () => {
    const shared = await category();
    const gone = await product({ stockQuantity: 0 }, { inCategory: shared });
    const suggested = await product({}, { inCategory: shared });

    await database.update({ collection: "products", context, data: { status: "retired" }, id: gone, overrideAccess: true });
    assert.deepEqual(ids(await loadSuggestions(await req(), [gone], now)), [suggested]);
    assert.deepEqual(await loadSuggestions(await req(), [2_000_000_000], now), []);
  });

  test("the timed offers run now and are in stock, and the one that ends first leads", async () => {
    const onSale = (from: number, until: number) => ({ saleFrom: at(from), salePrice: 60_000, saleUntil: at(until) });
    const later = await product({ variant: onSale(-10, 3) });
    const sooner = await product({ variant: onSale(-10, 2) });

    await product({ variant: onSale(1, 4) });
    await product({ variant: onSale(-10, -1) });
    await product({ stockQuantity: 0, variant: onSale(-10, 2) });
    await product();
    const offers = (await loadOffers(await req(), now)).filter(({ id }) => made.includes(Number(id)));

    assert.deepEqual(offers.map(({ id, saleEndsAt }) => [id, saleEndsAt]), [[sooner, at(2)], [later, at(3)]]);
    assert.equal(offers[0]?.prices.minimumPrice, 60_000);
  });

  test("the best sellers are published, in stock and sold at least once, in the order of their score", async () => {
    const sold = (salesScore: number) => ({ product: { salesScore } });
    const first = await product(sold(2_000_000_004));
    const second = await product(sold(2_000_000_001));

    await product({ ...sold(2_000_000_003), stockQuantity: 0 });
    await product(sold(2_000_000_002), { isPublished: false });
    const unsold = await product({ product: { salesScore: 0 } });
    const found = mine(await loadBestSellers(await req(), now));

    assert.equal(found.includes(unsold), false);
    assert.deepEqual(found.slice(0, 2), [first, second]);
  });
}
