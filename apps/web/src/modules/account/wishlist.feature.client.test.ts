import assert from "node:assert/strict";
import test from "node:test";

import { type FeatureShop, keptPage, runFeature } from "@test/run-feature";

import { changeWishlist } from "@/shared/lib/client";

import type { WishlistProduct } from "./profile.types";

import { useAccountWishlist } from "./wishlist.feature.client";

const member = { displayName: "مریم رضایی", hasPassword: true, id: 1, phone: "+989120000000", requiresProfileCompletion: false };
const product = (id: number) => ({ id, title: `محصول ${id}` }) as unknown as WishlistProduct;

/** The page of a member whose list the shop keeps. */
async function run(initial: WishlistProduct[], onList: Set<number>, answers: Record<string, unknown> = {}, within?: FeatureShop["within"]) {
  const page = await runFeature(() => useAccountWishlist(initial), {
    answers: { "GET /auth/me": member, "GET /wishlist": () => [...onList].map(product), ...answers },
    cookie: "nexload_sid_set=1",
    within,
  });

  // The list is asked in an effect, which React runs as the first render ends: its answer needs one more turn.
  await page.act(() => undefined);

  return page;
}
const ids = (products: WishlistProduct[]) => products.map(({ id }) => id);

test("the page shows the cards that are still on the list, and asks the server for nothing", async () => {
  const page = await run([product(401), product(402)], new Set([402]));

  assert.deepEqual([ids(page.now), page.router], [[402], []]);
  await page.close();
});

test("a product that a heart takes off leaves the page without reading it again", async () => {
  const page = await run([product(421), product(422)], new Set([421, 422]), { "DELETE /wishlist/421": { productIds: [422] } });

  await page.act(() => changeWishlist(421, false));

  assert.deepEqual([ids(page.now), page.router], [[422], []]);
  await page.close();
});

test("a product on the list without a card is asked for once for every change of the list", async () => {
  const onList = new Set([451, 452]);
  const { hide, Kept, show } = keptPage();
  const page = await run([product(451)], onList, {}, Kept);
  // Every visit reads the list again.
  const visitAgain = async () => {
    await page.act(hide);
    await page.act(show);
    await page.act(() => undefined);
  };

  assert.deepEqual([ids(page.now), page.router], [[451], ["refresh"]]);
  await visitAgain();
  assert.deepEqual(page.router, ["refresh"]);
  onList.add(453);
  await visitAgain();

  assert.deepEqual(page.router, ["refresh", "refresh"]);
  await page.close();
});
