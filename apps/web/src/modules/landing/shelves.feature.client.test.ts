import assert from "node:assert/strict";
import test from "node:test";

import { refusal, runFeature } from "@test/run-feature";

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
