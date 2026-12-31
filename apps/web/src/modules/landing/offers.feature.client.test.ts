import assert from "node:assert/strict";
import test from "node:test";

import { runFeature } from "@test/run-feature";

import type { LandingData } from "./_data.types";

import { useLandingOffers } from "./offers.feature.client";

const inTime = (ms: number) => new Date(Date.now() + ms).toISOString();
const offer = (id: number, saleEndsAt: string) => ({ id, saleEndsAt }) as LandingData["offers"][number];

test("an offer leaves at its end, also one that ended while the page was stored, and the countdown goes to the next end", async () => {
  const soon = offer(2, inTime(150));
  const late = offer(3, inTime(3_600_000));
  const page = await runFeature(() => useLandingOffers([late, offer(1, inTime(-1_000)), soon]));

  assert.deepEqual([page.now.offers.map(({ id }) => id), page.now.endsAt], [[3, 2], soon.saleEndsAt]);
  await new Promise((resolve) => setTimeout(resolve, 250));
  await page.act(() => {});

  assert.deepEqual([page.now.offers.map(({ id }) => id), page.now.endsAt], [[3], late.saleEndsAt]);
  await page.close();
});

test("without a running offer there is nothing to count down to", async () => {
  const page = await runFeature(() => useLandingOffers([offer(1, inTime(-1_000))]));

  assert.deepEqual(page.now, { endsAt: null, offers: [] });
  await page.close();
});
