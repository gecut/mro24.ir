import assert from "node:assert/strict";
import test from "node:test";

import { refusal, runFeature } from "@test/run-feature";
import { useState } from "react";

import { useQuickView } from "./quick-view.feature.client";

const run = (answers: Record<string, unknown>) => runFeature(() => {
  const [slug, open] = useState<null | string>(null);

  return { ...useQuickView(slug), open };
}, { answers });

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
