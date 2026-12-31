import assert from "node:assert/strict";
import test from "node:test";

import { latencyMsFor } from "./apply-latency.util";

test("latencyMsFor is zero for a normal shop", () => {
  assert.equal(latencyMsFor({ kind: "normal" }), 0);
});

test("latencyMsFor is the delay of a degraded shop", () => {
  assert.equal(latencyMsFor({ kind: "delay", ms: 2000 }), 2000);
});

test("latencyMsFor is zero for a suspended shop, which renders the notice instead of waiting", () => {
  assert.equal(latencyMsFor({ kind: "suspend" }), 0);
});
