import assert from "node:assert/strict";
import test from "node:test";

import { refusal, runFeature } from "@test/run-feature";
import { act } from "react";

import { apiQueries, shopQueryClient } from "@/shared/lib/client";

import type { LandingData } from "./_data.types";

import { useLandingShelves } from "./shelves.feature.client";

const productCard = ({ id }: { id: number }) => ({ id }) as LandingData["bestSellers"][number];
const category = { description: null, image: null, parentId: null, seoDescription: null, seoTitle: null, showOnHome: true };
const categories: LandingData["categories"] = ["dairy", "rice"].map((slug, index) => ({ ...category, id: index + 1, slug, title: slug }));
const firstShelf = { categorySlug: "dairy", products: [productCard({ id: 1 })], totalItems: 14 };
const listing = { items: [productCard({ id: 2 })], page: 1, pageSize: 10, totalItems: 31, totalPages: 4 };

test("the first shelf stands in the page, and nothing is asked for it", async () => {
  const page = await runFeature(() => useLandingShelves({ categories, firstShelf }));

  await page.act(({ select }) => select("dairy"));

  assert.deepEqual([page.now.category?.slug, page.now.shelf, page.calls], ["dairy", { kind: "ready", products: firstShelf.products, total: 14 }, []]);
  await page.close();
});

test("another category is read once, when it is chosen", async () => {
  const page = await runFeature(() => useLandingShelves({ categories, firstShelf }), { answers: { "GET /catalog/products": listing } });

  await page.act(({ select }) => select("rice"));
  assert.deepEqual([page.now.category?.slug, page.now.shelf], ["rice", { kind: "ready", products: listing.items, total: 31 }]);
  await page.act(({ select }) => select("dairy"));
  await page.act(({ select }) => select("rice"));

  assert.equal(page.calls.length, 1);
  await page.close();
});

test("a category that did not load is asked for again at the next press", async () => {
  let isDown = true;
  const page = await runFeature(() => useLandingShelves({ categories, firstShelf }), {
    answers: { "GET /catalog/products": () => (isDown ? refusal(503, "SERVICE_UNAVAILABLE", "در دسترس نیست.") : listing) },
  });

  await page.act(({ select }) => select("rice"));
  assert.deepEqual(page.now.shelf, { kind: "failed" });
  isDown = false;
  await page.act(({ select }) => select("rice"));

  assert.equal(page.now.shelf.kind, "ready");
  await page.close();
});

test("without a category there is no shelf", async () => {
  const page = await runFeature(() => useLandingShelves({ categories: [], firstShelf: null }));

  assert.deepEqual([page.now.category, page.now.shelf], [null, null]);
  await page.close();
});

const productsOf = (id: number) => ({ ...listing, items: [productCard({ id })] });
const idsOf = (shelf: ReturnType<typeof useLandingShelves>["shelf"]) => (shelf?.kind === "ready" ? shelf.products.map(({ id }) => id) : shelf?.kind);
const askedOf = (calls: { path: string }[]) => calls.map(({ path }) => new URL(path, "http://shop.test").searchParams.get("category"));

test("a category that was left while it loaded has its answer later", async () => {
  const waiting: Array<() => void> = [];
  const page = await runFeature(() => useLandingShelves({ categories, firstShelf }), {
    answers: { "GET /catalog/products": () => new Promise((resolve) => waiting.push(() => resolve(productsOf(3)))) },
  });

  await page.act(({ select }) => select("rice"));
  await page.act(({ select }) => select("dairy"));
  await page.act(() => waiting[0]?.());
  await page.act(({ select }) => select("rice"));

  assert.deepEqual([idsOf(page.now.shelf), page.calls.length], [[3], 1]);
  await page.close();
});

test("a failed category shows loading while a press or a new choice asks once more", async () => {
  let isDown = true;
  const waiting: Array<() => void> = [];
  const page = await runFeature(() => useLandingShelves({ categories, firstShelf }), {
    answers: {
      "GET /catalog/products": () => (isDown
        ? refusal(503, "SERVICE_UNAVAILABLE", "در دسترس نیست.")
        : new Promise((resolve) => waiting.push(() => resolve(listing)))),
    },
  });

  await page.act(({ select }) => select("rice"));
  await page.act(({ select }) => select("dairy"));
  isDown = false;
  await page.act(({ select }) => select("rice"));
  assert.deepEqual([page.now.shelf, page.calls.length], [{ kind: "loading" }, 2]);
  await page.close();

  isDown = true;
  const pressed = await runFeature(() => useLandingShelves({ categories, firstShelf }), {
    answers: {
      "GET /catalog/products": () => (isDown
        ? refusal(503, "SERVICE_UNAVAILABLE", "در دسترس نیست.")
        : new Promise((resolve) => waiting.push(() => resolve(listing)))),
    },
  });

  await pressed.act(({ select }) => select("rice"));
  isDown = false;
  await pressed.act(({ select }) => select("rice"));
  assert.deepEqual([pressed.now.shelf, pressed.calls.length], [{ kind: "loading" }, 2]);
  await pressed.close();
});

test("without a first shelf nothing is asked before a press", async () => {
  const page = await runFeature(() => useLandingShelves({ categories, firstShelf: null }), { answers: { "GET /catalog/products": listing } });

  assert.deepEqual([page.now.shelf, page.calls], [{ kind: "loading" }, []]);
  await page.act(({ select }) => select("dairy"));

  assert.deepEqual([page.now.shelf?.kind, askedOf(page.calls)], ["ready", ["dairy"]]);
  await page.close();
});

test("an answer older than five minutes shows at once and is read again; the products stay when that fails", async () => {
  let isDown = false;
  const page = await runFeature(() => useLandingShelves({ categories, firstShelf }), {
    answers: { "GET /catalog/products": () => (isDown ? refusal(503, "SERVICE_UNAVAILABLE", "در دسترس نیست.") : listing) },
  });
  const { queryKey } = apiQueries.catalog.listing.queryOptions({ input: { category: "rice", pageSize: 10, sort: "newest" } });

  await page.act(({ select }) => select("rice"));
  await page.act(({ select }) => select("dairy"));
  await act(async () => void shopQueryClient().setQueryData(queryKey, (known) => known, { updatedAt: Date.now() - 6 * 60_000 }));
  isDown = true;
  await page.act(({ select }) => select("rice"));

  assert.deepEqual([idsOf(page.now.shelf), page.calls.length], [[2], 2]);
  await page.close();
});
