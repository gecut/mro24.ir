import assert from "node:assert/strict";
import test from "node:test";

import { runFeature } from "@test/run-feature";
import { act, createElement, type ReactNode, useState } from "react";

import type { AwaitedCatalogFacets } from "./awaited.types";

import { type CatalogAction, type CatalogState, nextCatalogState, wholeShop } from "./_state.util";
import { useCatalogFilters } from "./filters.feature.client";
import { CatalogListingContext } from "./listing.feature.client";

const facets: AwaitedCatalogFacets = { brands: [], categories: [], hasSale: false, priceRange: { maximumPrice: 480_000, minimumPrice: 10_000 } };

/** The panel beside a listing with these filters, and every change that it asks for. `goTo` is the back button. */
async function run(applied: Partial<CatalogState> = {}) {
  const asked: CatalogAction[] = [];
  let goTo: (state: CatalogState) => void = () => undefined;
  const Within = ({ children }: { children: ReactNode }) => {
    const [filters, setFilters] = useState<CatalogState>({ ...wholeShop(), ...applied });
    const commit = (action: CatalogAction) => {
      asked.push(action);
      setFilters((current) => nextCatalogState(current, action));
    };

    goTo = setFilters;

    return createElement(CatalogListingContext, {
      value: { areFiltersOpen: false, commit, facets, filters, href: () => "/shop", pending: false, setFiltersOpen: () => undefined, total: 0 },
    }, children);
  };

  return { asked, goTo: (state: CatalogState) => goTo(state), page: await runFeature(useCatalogFilters, { within: Within }) };
}

const afterThePause = () => act(() => new Promise<void>((resolve) => setTimeout(resolve, 450)));

test("a price shows while it is dragged and is applied once, when the visitor stops", async () => {
  const { asked, page } = await run({ min: 50_000 });

  assert.deepEqual([page.now.price.maximum, page.now.price.values], [500_000, [50_000, 500_000]]);
  await page.act(({ price }) => price.change([50_000, 400_000]));
  await page.act(({ price }) => price.change([50_000, 300_000]));
  assert.deepEqual(page.now.price.values, [50_000, 300_000]);
  assert.deepEqual(asked, []);
  await afterThePause();

  assert.deepEqual(asked, [{ patch: { max: 300_000, min: 50_000 }, type: "filters" }]);
  assert.deepEqual(page.now.price.values, [50_000, 300_000]);
  await page.close();
});

test("a search is applied when the visitor pauses, and the field keeps the space that comes before the next word", async () => {
  const { asked, goTo, page } = await run();

  await page.act(({ search }) => search.change("شی"));
  await page.act(({ search }) => search.change("شیر "));
  assert.equal(page.now.search.text, "شیر ");
  await afterThePause();

  assert.deepEqual(asked, [{ query: "شیر ", type: "search" }]);
  assert.deepEqual([page.now.filters.q, page.now.search.text], ["شیر", "شیر "]);
  // Back in the history the field follows the results.
  await page.act(() => goTo(wholeShop()));
  assert.equal(page.now.search.text, "");
  await page.close();
});

test("clearing the filters also drops a price and a search that were not applied yet", async () => {
  const { asked, page } = await run({ category: "dairy" });

  await page.act(({ price }) => price.change([0, 300_000]));
  await page.act(({ search }) => search.change("شیر"));
  await page.act(({ reset }) => reset());
  assert.deepEqual([page.now.price.values, page.now.search.text, page.now.filters.category], [[0, 500_000], "", null]);
  await afterThePause();

  assert.deepEqual(asked, [{ type: "reset" }]);
  await page.close();
});

test("a choice is applied at once and touches no other filter", async () => {
  const { asked, page } = await run({ brand: "mihan" });

  await page.act(({ change }) => change({ category: "dairy" }));

  assert.deepEqual(asked, [{ patch: { category: "dairy" }, type: "filters" }]);
  assert.equal(page.now.filters.brand, "mihan");
  await page.close();
});
