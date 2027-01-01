import assert from "node:assert/strict";
import { beforeEach, test } from "node:test";

import { captureLogs } from "@repo/observability/testing";

import { mockCms, send } from "../../../test/rpc-harness";

const cms = mockCms("catalog.listSuggestions");

beforeEach(() => {
  cms.reset();
  captureLogs("api");
});

test("anyone may ask what fits the products of a cart", async () => {
  cms.stub("catalog.listSuggestions", async () => []);
  const response = await send("GET", "/catalog/suggestions?productIds[0]=4&productIds[1]=9");

  assert.equal(response.status, 200);
  assert.deepEqual(cms.calls, [{ input: { productIds: [4, 9], }, operation: "catalog.listSuggestions", }]);
});

test("a question without a product, or with too many, never reaches the CMS", async () => {
  const many = Array.from({ length: 101, }, (_, index) => `productIds[${index}]=${index + 1}`).join("&");

  for (const query of ["", `?${many}`]) {
    assert.equal((await send("GET", `/catalog/suggestions${query}`)).status, 400);
  }
  assert.deepEqual(cms.calls, []);
});
