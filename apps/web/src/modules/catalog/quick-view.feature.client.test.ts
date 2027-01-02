import assert from "node:assert/strict";
import test from "node:test";

import { focusManager, onlineManager } from "@tanstack/react-query";
import { keptPage, refusal, runFeature } from "@test/run-feature";
import { useState } from "react";

import { type QuickView, useQuickView } from "./quick-view.feature.client";

/** `frames` holds what every render gave the look. */
const run = async (answers: Record<string, unknown>, within?: Parameters<typeof runFeature>[1]) => {
  const frames: string[] = [];
  const page = await runFeature(() => {
    const [slug, open] = useState<null | string>(null);
    const feature = useQuickView(slug);

    frames.push(frameOf(feature.view));

    return { ...feature, open };
  }, { ...within, answers });

  return Object.assign(page, { frames });
};

const frameOf = (view: QuickView) => (view.kind === "ready" ? `ready ${(view.product as unknown as { price: number }).price}` : view.kind);

/** A product whose price the test sets, and whose answer it may hold back. */
function tea() {
  let price = 1;
  let held: null | PromiseWithResolvers<unknown> = null;

  return {
    answer: () => held?.promise ?? { id: 1, price },
    hold: () => {
      held = Promise.withResolvers();
    },
    release: (next: number) => {
      price = next;
      held?.resolve({ id: 1, price });
      held = null;
    },
  };
}

test("a product is read when its sheet opens, and again the next time", async () => {
  const page = await run({ "GET /catalog/products/tea": { id: 1 } });

  assert.deepEqual(page.calls, []);
  await page.act(({ open }) => open("tea"));
  assert.deepEqual(page.now.view, { kind: "ready", product: { id: 1 } });
  await page.act(({ open }) => open(null));
  // The sheet leaves the screen with its product.
  assert.equal(page.now.view.kind, "ready");
  await page.act(({ open }) => open("tea"));

  assert.equal(page.calls.length, 2);
  await page.close();
});

test("a product that is gone says so, and any other failure can be tried again", async () => {
  let answer: unknown = refusal(503, "SERVICE_UNAVAILABLE", "بعداً تلاش کنید.");
  const page = await run({ "GET /catalog/products/old": () => refusal(404, "NOT_FOUND", "پیدا نشد."), "GET /catalog/products/tea": () => answer });
  const kind = () => page.now.view.kind;

  await page.act(({ open }) => open("tea"));
  assert.equal(kind(), "failed");
  answer = { id: 1 };
  await page.act(({ retry }) => retry());
  assert.equal(kind(), "ready");
  await page.act(({ open }) => open("old"));
  assert.equal(kind(), "gone");
  await page.close();
});

test("a late answer for the product before never shows under the next one", async () => {
  let answer = (_value: unknown) => {};
  const page = await run({
    "GET /catalog/products/slow": () => new Promise((resolve) => { answer = resolve; }),
    "GET /catalog/products/tea": { id: 1 },
  });

  await page.act(({ open }) => open("slow"));
  await page.act(({ open }) => open("tea"));
  await page.act(() => answer({ id: 9 }));
  assert.deepEqual(page.now.view, { kind: "ready", product: { id: 1 } });
  await page.close();
});

test("a product that is opened again shows the new price, never the old one first", async () => {
  const shop = tea();
  const page = await run({ "GET /catalog/products/tea": shop.answer });
  const { frames } = page;

  await page.act(({ open }) => open("tea"));
  await page.act(({ open }) => open(null));
  shop.hold();
  const before = frames.length;

  await page.act(({ open }) => open("tea"));
  await page.act(() => shop.release(2));

  assert.deepEqual([...new Set(frames.slice(before))], ["loading", "ready 2"]);
  await page.close();
});

test("the sheet keeps what it showed on every render while it leaves", async () => {
  const shop = tea();
  const page = await run({ "GET /catalog/products/tea": shop.answer });
  const { frames } = page;

  await page.act(({ open }) => open("tea"));
  let before = frames.length;

  await page.act(({ open }) => open(null));
  assert.deepEqual([...new Set(frames.slice(before))], ["ready 1"]);

  // Closed before the answer: it stays as it was.
  shop.hold();
  await page.act(({ open }) => open("tea"));
  before = frames.length;
  await page.act(({ open }) => open(null));
  await page.act(() => shop.release(2));
  assert.deepEqual([...new Set(frames.slice(before))], ["loading"]);
  await page.close();
});

test("the next product never shows the one before", async () => {
  const shop = tea();
  const page = await run({ "GET /catalog/products/coffee": { id: 2, price: 7 }, "GET /catalog/products/tea": shop.answer });
  const { frames } = page;

  await page.act(({ open }) => open("tea"));
  await page.act(({ open }) => open(null));
  const before = frames.length;

  await page.act(({ open }) => open("coffee"));
  assert.deepEqual([...new Set(frames.slice(before))], ["loading", "ready 7"]);
  await page.close();
});

test("a kept page with an open sheet reads the product once more when it is shown", async () => {
  const kept = keptPage();
  const shop = tea();
  const page = await run({ "GET /catalog/products/tea": shop.answer }, { within: kept.Kept });
  const { frames } = page;

  await page.act(({ open }) => open("tea"));
  await page.act(() => kept.hide());
  shop.hold();
  const before = frames.length;

  await page.act(() => kept.show());
  assert.equal(page.now.view.kind, "loading");
  await page.act(() => shop.release(2));

  assert.deepEqual(page.now.view, { kind: "ready", product: { id: 1, price: 2 } });
  assert.equal(page.calls.length, 2);
  // The frame that the page had kept may be drawn once; after "loading" the old price never comes back.
  const shown = frames.slice(before);

  assert.ok(!shown.slice(shown.indexOf("loading")).includes("ready 1"), shown.join());
  await page.close();
});

test("an open sheet is not read again by itself: the chosen variant and count stay", async () => {
  const shop = tea();
  const page = await run({ "GET /catalog/products/tea": shop.answer });
  const { frames } = page;

  await page.act(({ open }) => open("tea"));
  const before = frames.length;

  await page.act(() => {
    focusManager.setFocused(false);
    focusManager.setFocused(true);
    onlineManager.setOnline(false);
    onlineManager.setOnline(true);
  });

  assert.equal(page.calls.length, 1);
  assert.ok(frames.slice(before).every((frame) => frame === "ready 1"));
  focusManager.setFocused(undefined);
  await page.close();
});
