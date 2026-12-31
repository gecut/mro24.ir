import assert from "node:assert/strict";
import test from "node:test";

import type { LicenseConfig } from "./license-state.util";

import { resolveLicenseState } from "./license-state.util";

const hour = 3_600_000;
const config: LicenseConfig = { degradeLatencyMs: 2000, enforce: true, graceMs: 6 * hour, hardGraceMs: 72 * hour };
const base = { lastValidAt: 0, lastValue: 0, now: 0, startedAt: 0 };

test("resolveLicenseState is always normal when enforcement is off", () => {
  assert.deepEqual(resolveLicenseState({ ...base, lastValue: -1, now: 100 * hour }, { ...config, enforce: false }), { kind: "normal" });
});

test("resolveLicenseState applies a fresh verdict inside the grace window", () => {
  assert.deepEqual(resolveLicenseState({ ...base, lastValue: 0, now: hour }, config), { kind: "normal" });
  assert.deepEqual(resolveLicenseState({ ...base, lastValue: -1, now: hour }, config), { kind: "suspend" });
  assert.deepEqual(resolveLicenseState({ ...base, lastValue: 250, now: hour }, config), { kind: "delay", ms: 250 });
});

test("resolveLicenseState escalates a normal shop to the degrade latency past the grace window", () => {
  assert.deepEqual(resolveLicenseState({ ...base, lastValue: 0, now: 7 * hour }, config), { kind: "delay", ms: 2000 });
});

test("resolveLicenseState keeps the larger of the verdict delay and the degrade latency past the grace window", () => {
  assert.deepEqual(resolveLicenseState({ ...base, lastValue: 500, now: 7 * hour }, config), { kind: "delay", ms: 2000 });
  assert.deepEqual(resolveLicenseState({ ...base, lastValue: 3000, now: 7 * hour }, config), { kind: "delay", ms: 3000 });
});

test("resolveLicenseState keeps a suspended shop suspended past the grace window", () => {
  assert.deepEqual(resolveLicenseState({ ...base, lastValue: -1, now: 7 * hour }, config), { kind: "suspend" });
});

test("resolveLicenseState suspends once past the hard grace window", () => {
  assert.deepEqual(resolveLicenseState({ ...base, lastValue: 0, now: 80 * hour }, config), { kind: "suspend" });
  assert.deepEqual(resolveLicenseState({ ...base, lastValue: 250, now: 80 * hour }, config), { kind: "suspend" });
});

test("resolveLicenseState gives a boot with no verdict yet the grace window from the start time", () => {
  const fresh = { lastValidAt: null, lastValue: null, now: hour, startedAt: 0 };

  assert.deepEqual(resolveLicenseState(fresh, config), { kind: "normal" });
  assert.deepEqual(resolveLicenseState({ ...fresh, now: 7 * hour }, config), { kind: "delay", ms: 2000 });
  assert.deepEqual(resolveLicenseState({ ...fresh, now: 80 * hour }, config), { kind: "suspend" });
});
