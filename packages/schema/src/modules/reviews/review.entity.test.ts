import assert from "node:assert/strict";
import test from "node:test";

import { orderReviewInput, reviewEntity, siteReviewInput } from "./review.entity";

test("a review of the shop needs a name and words; the city is optional", () => {
  const review = { authorName: "سارا", body: "همه چیز تازه بود", rating: 5, };

  assert.equal(siteReviewInput.safeParse(review).success, true);
  assert.equal(siteReviewInput.safeParse({ ...review, city: "تهران", }).success, true);
  assert.equal(siteReviewInput.safeParse({ ...review, authorName: " ", }).success, false);
  assert.equal(siteReviewInput.safeParse({ ...review, body: " ", }).success, false);
});

test("a rating is a whole number from one to five", () => {
  for (const rating of [1, 5]) assert.equal(orderReviewInput.safeParse({ body: "خوب بود", rating, }).success, true);
  for (const rating of [0, 6, 4.5]) assert.equal(orderReviewInput.safeParse({ body: "خوب بود", rating, }).success, false);
});

test("a review comes from an order or from the home page", () => {
  assert.equal(reviewEntity.fields.source.schema.safeParse("order").success, true);
  assert.equal(reviewEntity.fields.source.schema.safeParse("product").success, false);
});
