import assert from "node:assert/strict";
import test from "node:test";

import { refusal, runFeature } from "@test/run-feature";
import { act } from "react";

import type { ToastMessage } from "@/shared/lib";

import type { ArticleListing } from "./_article.types";

import { useArticleList } from "./list.feature.client";

const listing = (title: string, totalItems = 1, page = 1) => ({
  items: [{ id: 1, title }], page, pageSize: 6, totalItems, totalPages: Math.ceil(totalItems / 6),
}) as unknown as ArticleListing;
const asked = (path = "") => Object.fromEntries(new URL(path, "http://shop.test").searchParams);
const pause = (milliseconds: number) => act(() => new Promise<void>((resolve) => setTimeout(resolve, milliseconds)));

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
