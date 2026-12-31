import assert from "node:assert/strict";
import test from "node:test";

import { refusal, runFeature } from "@test/run-feature";
import { act } from "react";

import { useSearchField } from "./field.feature.client";

const listing = (...titles: string[]) => ({ items: titles.map((title, index) => ({ id: index + 1, title })), page: 1, totalItems: titles.length, totalPages: 1 });
const run = (answers: Record<string, unknown>) => runFeature(() => useSearchField({ pageSize: 6 }), { answers });
const searched = (path = "") => Object.fromEntries(new URL(path, "http://shop.test").searchParams);

/** The shop is asked after a pause of 180 ms in the typing. */
const pause = (milliseconds = 250) => act(() => new Promise<void>((resolve) => setTimeout(resolve, milliseconds)));

test("typing asks the shop once, for the text after the last key", async () => {
  const page = await run({ "GET /catalog/products": listing("خامه ترش") });

  await page.act(({ setQuery }) => setQuery("خامه"));
  await page.act(({ setQuery }) => setQuery("خامه ترش"));
  await pause();

  assert.equal(page.calls.length, 1);
  assert.deepEqual(searched(page.calls[0]?.path), { page: "1", pageSize: "6", query: "خامه ترش" });
  assert.deepEqual(page.now.results, { items: [{ id: 1, title: "خامه ترش" }], query: "خامه ترش", total: 1 });

  // The answer is kept, so the same text shows it again without a call.
  await page.act(({ setQuery }) => setQuery(""));
  assert.equal(page.now.results, null);
  await page.act(({ setQuery }) => setQuery("خامه ترش"));
  assert.deepEqual(page.now.results, { items: [{ id: 1, title: "خامه ترش" }], query: "خامه ترش", total: 1 });
  assert.equal(page.calls.length, 1);
  await page.close();
});

test("a late answer for an older text does not replace the results of the newer one", async () => {
  let answerLate = () => {};
  const late = new Promise((resolve) => {
    answerLate = () => resolve(listing("پنیر"));
  });
  const page = await run({
    "GET /catalog/products": ({ path }: { path: string }) => (searched(path).query === "پنیر سفید" ? listing("پنیر سفید") : late),
  });

  await page.act(({ setQuery }) => setQuery("پنیر"));
  await pause();
  await page.act(({ setQuery }) => setQuery("پنیر سفید"));
  await pause();
  assert.equal(page.calls.length, 2);
  await page.act(() => answerLate());

  assert.deepEqual(page.now.results, { items: [{ id: 1, title: "پنیر سفید" }], query: "پنیر سفید", total: 1 });
  await page.close();
});

test("a shop that refuses shows no results, not an empty shop", async () => {
  const page = await run({ "GET /catalog/products": () => refusal(503, "SERVICE_UNAVAILABLE", "فروشگاه پاسخ نمی‌دهد.") });

  await page.act(({ setQuery }) => setQuery("نان"));
  await pause();

  assert.equal(page.now.results, null);
  await page.close();
});

test("all results of a text open in the shop; without a text nothing opens", async () => {
  const page = await run({ "GET /catalog/products": listing() });

  await page.act(({ showAll }) => assert.equal(showAll(), false));
  assert.deepEqual(page.router, []);
  await page.act(({ setQuery }) => setQuery(" روغن زیتون "));
  await page.act(({ showAll }) => assert.equal(showAll(), true));

  assert.deepEqual(page.router, ["push /shop/results?q=%D8%B1%D9%88%D8%BA%D9%86+%D8%B2%DB%8C%D8%AA%D9%88%D9%86"]);
  await page.close();
});

test("a chosen product opens its page and empties the field", async () => {
  const page = await run({ "GET /catalog/products": listing() });

  await page.act(({ setQuery }) => setQuery("ماست"));
  await page.act(({ openProduct }) => openProduct("mast"));

  assert.deepEqual(page.router, ["push /shop/mast"]);
  assert.equal(page.now.query, "");
  await page.close();
});
