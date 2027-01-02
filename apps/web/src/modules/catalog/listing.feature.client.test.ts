import assert from "node:assert/strict";
import test from "node:test";

import { runFeature } from "@test/run-feature";
import { AppRouterContext, type AppRouterInstance } from "next/dist/shared/lib/app-router-context.shared-runtime";
import { createElement, type FunctionComponent, type ReactNode, use, useState } from "react";

import type { AwaitedCatalogFacets } from "./awaited.types";

import { CatalogProvider, ResultsArrival } from "./_listing.provider.client";
import { ListingNavigationProvider } from "./_navigation.provider.client";
import { catalogHref, type CatalogState, wholeShop } from "./_state.util";
import { useCatalogListing } from "./listing.feature.client";

const facets: AwaitedCatalogFacets = { brands: [], categories: [], hasSale: false, priceRange: null };

function listing(applied: CatalogState, children: ReactNode, total = 90) {
  return createElement(ListingNavigationProvider, null,
    createElement(CatalogProvider as FunctionComponent<{ applied: CatalogState; facets: AwaitedCatalogFacets }>, { applied, facets },
      children, createElement(ResultsArrival, { href: catalogHref(applied), total })));
}

const run = (applied: Partial<CatalogState> = {}) =>
  runFeature(useCatalogListing, { within: ({ children }) => listing({ ...wholeShop(), ...applied }, children) });

test("a filter leads to its results, which start at the first page", async () => {
  const page = await run({ category: "bags", page: 3 });

  await page.act(({ commit }) => commit({ patch: { brand: "nex" }, type: "filters" }));

  assert.deepEqual(page.router, ["push /shop/results?category=bags&brand=nex"]);
  await page.close();
});

test("a link of the listing has the address that its press leads to", async () => {
  const page = await run({ category: "bags" });

  assert.equal(page.now.href({ page: 2, type: "page" }), "/shop/c/bags/page/2");
  await page.act(({ commit }) => commit({ page: 2, type: "page" }));

  assert.deepEqual(page.router, ["push /shop/c/bags/page/2"]);
  await page.close();
});

test("the filters know how many products the results hold, and stay open while a filter leads to another page", async () => {
  const page = await run();

  assert.deepEqual([page.now.total, page.now.areFiltersOpen], [90, false]);
  await page.act(({ setFiltersOpen }) => setFiltersOpen(true));
  await page.act(({ commit }) => commit({ patch: { inStock: true }, type: "filters" }));

  assert.equal(page.now.areFiltersOpen, true);
  // Filters that close give the focus back 50 ms later. Left open at the end, that would run in the next case, when
  // this browser is gone.
  await page.act(({ setFiltersOpen }) => setFiltersOpen(false));
  await new Promise((resolve) => setTimeout(resolve, 60));
  await page.close();
});

test("a press that changes nothing leads nowhere", async () => {
  const page = await run({ sort: "price-asc" });

  await page.act(({ commit }) => commit({ sort: "price-asc", type: "sort" }));

  assert.deepEqual(page.router, []);
  await page.close();
});

test("a second press before the answer keeps the first one", async () => {
  const addresses: string[] = [];
  let arrive: () => void = () => undefined;
  const nextPage = new Promise<void>((resolve) => (arrive = resolve));

  /** A router that waits for the next page, as the real one does. */
  function SlowRouter({ children }: { children: ReactNode }) {
    const [waitsFor, setWaitsFor] = useState<null | Promise<void>>(null);

    if (waitsFor) use(waitsFor);
    const router = {
      push: (href: string) => {
        addresses.push(href);
        setWaitsFor(nextPage);
      },
    } as unknown as AppRouterInstance;

    return createElement(AppRouterContext.Provider, { value: router }, listing(wholeShop(), children));
  }
  const page = await runFeature(useCatalogListing, { within: SlowRouter });

  await page.act(({ commit }) => commit({ patch: { inStock: true }, type: "filters" }));
  assert.equal(page.now.pending, true);
  assert.equal(page.now.filters.inStock, true);
  await page.act(({ commit }) => commit({ sort: "best-selling", type: "sort" }));

  assert.deepEqual(addresses, ["/shop/results?inStock=1", "/shop/results?inStock=1&sort=best-selling"]);
  await page.act(() => arrive());
  assert.equal(page.now.pending, false);
  await page.close();
});

test("the sort that is already on leads nowhere, also from a later page", async () => {
  const page = await run({ category: "bags", page: 3 });

  await page.act(({ commit }) => commit({ sort: "newest", type: "sort" }));

  assert.deepEqual(page.router, []);
  await page.close();
});
