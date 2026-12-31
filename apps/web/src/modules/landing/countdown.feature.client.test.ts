import assert from "node:assert/strict";
import test from "node:test";

import { runFeature } from "@test/run-feature";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";

import { timeLeft, useLandingCountdown } from "./countdown.feature.client";

const end = "2026-01-03T00:00:00.000Z";

test("the time left is whole days, hours, minutes and seconds, and never less than nothing", () => {
  assert.deepEqual(timeLeft(end, Date.parse("2026-01-01T01:02:03.000Z")), { days: 1, hours: 22, minutes: 57, seconds: 57 });
  assert.deepEqual(timeLeft(end, Date.parse(end) - 1), { days: 0, hours: 0, minutes: 0, seconds: 1 });
  assert.deepEqual(timeLeft(end, Date.parse(end) + 5_000), { days: 0, hours: 0, minutes: 0, seconds: 0 });
});

test("the stored page holds no time, and the browser counts down every second", async () => {
  const Stored = () => createElement("p", null, String(useLandingCountdown(end)));

  assert.equal(renderToStaticMarkup(createElement(Stored)), "<p>null</p>");
  const endsAt = new Date(Date.now() + 30_000).toISOString();
  const page = await runFeature(() => useLandingCountdown(endsAt));
  const first = page.now?.seconds ?? 0;

  await new Promise((resolve) => setTimeout(resolve, 1_100));
  await page.act(() => {});
  assert.ok((page.now?.seconds ?? 0) < first);
  await page.close();
});
