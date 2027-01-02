import assert from "node:assert/strict";
import test from "node:test";

import { pause, refusal, runFeature } from "@test/run-feature";
import { act } from "react";

import type { ToastMessage } from "@/shared/lib";

import { apiQueries, shopQueryClient } from "@/shared/lib/client";

import type { ArticleListing } from "./_article.types";

import { useArticleList } from "./list.feature.client";

const listing = (title: string, totalItems = 1, page = 1) => ({
  items: [{ id: 1, title }], page, pageSize: 6, totalItems, totalPages: Math.ceil(totalItems / 6),
}) as unknown as ArticleListing;
const asked = (path = "") => Object.fromEntries(new URL(path, "http://shop.test").searchParams);

async function open(answer: unknown) {
  const told: ToastMessage[] = [];
  const page = await runFeature(() => useArticleList(listing("همه", 13), (message) => void told.push(message)), { answers: { "GET /content/articles": answer } });

  return { ...page, get now() {
    return page.now;
  }, titles: () => page.now.articles.map(({ title }) => title), told };
}

test("the stored first page is there without a call", async () => {
  const page = await open(listing("هیچ"));

  assert.deepEqual(page.titles(), ["همه"]);
  assert.equal(page.now.totalItems, 13);
  assert.equal(page.now.totalPages, 3);
  assert.deepEqual(page.calls, []);
  await page.close();
});

test("a category asks the shop and starts at its first page; all articles come back without a call", async () => {
  const page = await open(({ path }: { path: string }) => listing(asked(path).categorySlug ?? `صفحه ${asked(path).page}`, 13));

  await page.act(({ setPage }) => setPage(2));
  await pause(20);
  assert.deepEqual(page.titles(), ["صفحه 2"]);
  assert.equal(page.now.page, 2);
  await page.act(({ selectCategory }) => selectCategory("cold-chain"));
  await pause(20);
  assert.deepEqual(asked(page.calls[1]?.path), { categorySlug: "cold-chain", page: "1", pageSize: "6" });
  assert.deepEqual(page.titles(), ["cold-chain"]);
  await page.act(({ selectCategory }) => selectCategory(null));

  assert.deepEqual(page.titles(), ["همه"]);
  assert.equal(page.calls.length, 2);
  await page.close();
});

test("typing asks once, for the last text", async () => {
  const page = await open(listing("ماست", 1));

  await page.act(({ setSearch }) => setSearch("ما"));
  await page.act(({ setSearch }) => setSearch("ماست "));
  await pause(300);

  assert.deepEqual(page.calls.map(({ path }) => asked(path)), [{ page: "1", pageSize: "6", query: "ماست" }]);
  assert.deepEqual(page.titles(), ["ماست"]);
  assert.equal(page.now.search, "ماست ");
  await page.close();
});

test("a view that cannot be loaded leaves the last list and says so", async () => {
  const page = await open(() => refusal(503, "SERVICE_UNAVAILABLE", "فروشگاه پاسخ نمی‌دهد."));

  await page.act(({ selectCategory }) => selectCategory("cold-chain"));
  await pause(20);

  assert.deepEqual(page.titles(), ["همه"]);
  assert.deepEqual(page.told.map(({ tone }) => tone), ["danger"]);
  await page.close();
});

test("the last list stays while the next view is on its way and when it fails, and each choice of a failed view is told once", async () => {
  let answerLate = () => {};
  const late = new Promise((resolve) => {
    answerLate = () => resolve(refusal(503, "SERVICE_UNAVAILABLE", "فروشگاه پاسخ نمی‌دهد."));
  });
  let isLate = true;
  const page = await open(({ path }: { path: string }) => {
    if (asked(path).categorySlug !== "broken") return listing(asked(path).categorySlug ?? "?");
    if (!isLate) return refusal(503, "SERVICE_UNAVAILABLE", "فروشگاه پاسخ نمی‌دهد.");
    isLate = false;

    return late;
  });

  await page.act(({ selectCategory }) => selectCategory("cold-chain"));
  await pause(20);
  await page.act(({ selectCategory }) => selectCategory(null));
  await page.act(({ selectCategory }) => selectCategory("broken"));
  await pause(20);
  assert.deepEqual(page.titles(), ["cold-chain"]);
  assert.equal(page.told.length, 0);
  await page.act(() => answerLate());
  await pause(20);
  assert.deepEqual(page.titles(), ["cold-chain"]);
  assert.equal(page.told.length, 1);

  await page.act(({ selectCategory }) => selectCategory("cold-chain"));
  await pause(20);
  await page.act(({ selectCategory }) => selectCategory("broken"));
  await pause(20);

  assert.deepEqual(page.titles(), ["cold-chain"]);
  assert.equal(page.told.length, 2);
  assert.equal(page.calls.length, 3);
  await page.close();
});

test("the list does not change while words are typed, and emptied words bring the first view at once", async () => {
  const page = await open(({ path }: { path: string }) => listing(asked(path).query ?? `صفحه ${asked(path).page}`, 13));

  await page.act(({ setPage }) => setPage(2));
  await pause(20);
  await page.act(({ setSearch }) => setSearch("ما"));
  assert.deepEqual(page.titles(), ["صفحه 2"]);
  assert.equal(page.now.page, 1);
  assert.equal(page.calls.length, 1);
  await page.act(({ setSearch }) => setSearch(""));
  await pause(300);

  assert.deepEqual(page.titles(), ["همه"]);
  assert.equal(page.calls.length, 1);
  await page.close();
});

test("a list that was never shown does not appear while the words typed after it are on their way", async () => {
  let answerCategory = () => {};
  const late = new Promise((resolve) => {
    answerCategory = () => resolve(listing("ب"));
  });
  const page = await open(({ path }: { path: string }) => {
    if (asked(path).query) return new Promise(() => {});

    return asked(path).categorySlug === "b" ? late : listing("الف");
  });

  await page.act(({ selectCategory }) => selectCategory("a"));
  await pause(20);
  await page.act(({ selectCategory }) => selectCategory("b"));
  await page.act(({ setSearch }) => setSearch("ماست"));
  await page.act(() => answerCategory());
  assert.deepEqual(page.titles(), ["الف"]);
  await pause(300);

  assert.equal(page.calls.length, 3);
  assert.deepEqual(page.titles(), ["الف"]);
  await page.close();
});

test("typed words whose answer is older than five minutes wait for the pause again", async () => {
  const page = await open(listing("ماست"));

  await page.act(({ setSearch }) => setSearch("ماست"));
  await pause(300);
  await page.act(({ setSearch }) => setSearch(""));
  await pause(20);
  const { queryKey } = apiQueries.content.listArticles.queryOptions({ input: { page: 1, pageSize: 6, query: "ماست" } });

  await act(async () => void shopQueryClient().setQueryData(queryKey, listing("ماست"), { updatedAt: Date.now() - 6 * 60_000 }));
  await page.act(({ setSearch }) => setSearch("ماست"));
  await pause(60);
  assert.equal(page.calls.length, 1);
  await pause(300);

  assert.equal(page.calls.length, 2);
  await page.close();
});
