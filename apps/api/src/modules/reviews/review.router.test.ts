import assert from "node:assert/strict";
import { beforeEach, test } from "node:test";

import { captureLogs } from "@repo/observability/testing";

import { cookieFor, mockCms, send } from "../../../test/rpc-harness";

const cms = mockCms("reviews.submitForOrder");
const review = { body: "همه چیز تازه رسید.", rating: 5, };

beforeEach(() => {
  cms.reset();
  captureLogs("api");
});

test("the review of an order is sent for the signed-in customer, whoever the body names", async () => {
  cms.stub("reviews.submitForOrder", async () => ({ ...review, createdAt: "2026-12-20T10:00:00.000Z", id: 5, status: "pending", }));
  const response = await send("POST", "/orders/41/reviews", { cookie: cookieFor(1_001), json: { ...review, customerId: 7, }, });

  assert.equal(response.status, 200);
  assert.deepEqual(cms.calls, [{ input: { ...review, customerId: 1_001, orderId: "41", }, operation: "reviews.submitForOrder", }]);
});

test("the review of an order needs a session", async () => {
  const response = await send("POST", "/orders/41/reviews", { json: review, });

  assert.equal(response.status, 401);
  assert.deepEqual(cms.calls, []);
});
