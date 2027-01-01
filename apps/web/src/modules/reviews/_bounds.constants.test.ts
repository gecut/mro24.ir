import assert from "node:assert/strict";
import test from "node:test";

import { apiContract } from "@repo/contracts/api";

import { reviewLengths, reviewRatings } from "./_bounds.constants";

const accepts = (change: Record<string, unknown>) =>
  apiContract.reviews.submitForShop["~orpc"].inputSchema?.safeParse({ authorName: "سارا", body: "خوب", rating: 5, ...change }).success;

test("the longest texts of a review are the ones of the contract", () => {
  for (const [name, length] of Object.entries(reviewLengths)) {
    assert.deepEqual([length, length + 1].map((count) => accepts({ [name]: "a".repeat(count) })), [true, false], name);
  }
});

test("the ratings are the ones of the contract", () => {
  assert.deepEqual([0, ...reviewRatings, 6].map((rating) => accepts({ rating })), [false, true, true, true, true, true, false]);
});
