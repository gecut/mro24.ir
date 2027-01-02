import assert from "node:assert/strict";
import test from "node:test";

import { isPublicQueryKey } from "./_public-query.util";
import { apiQueries } from "./api-queries.adapter.client";

test("the catalog and the content are public", () => {
  assert.equal(isPublicQueryKey(apiQueries.catalog.detail.queryKey({ input: { slug: "tea" } as never })), true);
  assert.equal(isPublicQueryKey(apiQueries.content.listArticles.queryKey({ input: {} })), true);
  assert.equal(isPublicQueryKey(apiQueries.catalog.key()), true);
});

test("everything else belongs to a person", () => {
  assert.equal(isPublicQueryKey(apiQueries.wishlist.list.queryKey({ input: {} })), false);
  assert.equal(isPublicQueryKey(apiQueries.cart.get.queryKey({ input: {} })), false);
  assert.equal(isPublicQueryKey(apiQueries.reviews.list.queryKey({ input: { productId: 1 } as never })), false);
  assert.equal(isPublicQueryKey(["catalog"]), false);
});
