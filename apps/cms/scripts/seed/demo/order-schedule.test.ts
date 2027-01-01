import assert from "node:assert/strict";
import test from "node:test";

import { orderTimes, tehranMoment } from "./order-schedule";

const now = new Date("2026-12-27T05:00:00.000Z");
const iso = (moment: Date) => moment.toISOString();

test("a moment of the demo is a day before the run at an hour of Tehran", () => {
  // Half past eight in the morning in Tehran is five o'clock UTC.
  assert.equal(iso(tehranMoment(now, 3, 14.5)), "2026-12-24T11:00:00.000Z");
  assert.equal(iso(tehranMoment(now, 0, 0)), "2026-12-26T20:30:00.000Z");
});

test("the shop works on an order in the daytime after its placement, and the courier delivers the next day", () => {
  const placedAt = tehranMoment(now, 10, 21);
  const courier = orderTimes(placedAt, "courier");

  assert.equal(iso(courier.paid), "2026-12-17T17:36:00.000Z");
  assert.equal(iso(courier.processing), iso(tehranMoment(now, 9, 9.75)));
  assert.equal(iso(courier.shipped), iso(tehranMoment(now, 9, 15.25)));
  assert.equal(iso(courier.delivered), iso(tehranMoment(now, 9, 18.5)));
});
