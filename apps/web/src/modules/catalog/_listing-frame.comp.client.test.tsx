import assert from "node:assert/strict";
import test from "node:test";

import { runLook } from "@test/run-look";
import { PathnameContext, SearchParamsContext } from "next/dist/shared/lib/hooks-client-context.shared-runtime";

import type { AwaitedCatalogFacets } from "./awaited.types";

import { ListingFilters, ListingStrip } from "./_listing-frame.comp.client";
import { CatalogProvider, ResultsArrival } from "./_listing.provider.client";
import { ListingNavigationProvider } from "./_navigation.provider.client";
import { wholeShop } from "./_state.util";
import { ListingToolbar } from "./_toolbar.comp.client";

const category = { description: null, image: null, parentId: null, seoDescription: null, seoTitle: null, showOnHome: true };
const facets: AwaitedCatalogFacets = {
  brands: [{ count: 3, slug: "kaleh", title: "کاله" }],
  categories: [{ ...category, id: 1, slug: "dairy", title: "لبنیات" }],
  hasSale: true,
  priceRange: { maximumPrice: 500_000, minimumPrice: 10_000 },
};

const listing = (
  <PathnameContext.Provider value="/shop"><SearchParamsContext.Provider value={new URLSearchParams()}>
    <ListingNavigationProvider>
      <ListingStrip facets={facets} />
      <ListingFilters facets={facets} />
        <CatalogProvider applied={wholeShop()} facets={facets}>
          <ResultsArrival href="/shop" total={31} />
          <ListingToolbar totalItems={31} />
        </CatalogProvider>
    </ListingNavigationProvider>
  </SearchParamsContext.Provider></PathnameContext.Provider>
);

test("the panel, the strip and the order lead to their results", async () => {
  const look = await runLook(listing);

  await look.press("کاله");
  await look.press("لبنیات");
  await look.press("ارزان‌ترین");

  // The router of the test never arrives, so each press starts from the whole shop again.
  assert.deepEqual(look.router, ["push /shop/results?brand=kaleh", "push /shop/c/dairy", "push /shop/results?sort=price-asc"]);
  assert.match(look.text(), /۳۱ کالا/);
  await look.close();
});

test("the filters of a phone open in a sheet that counts the products", async () => {
  const look = await runLook(listing);

  await look.press("فیلترها");
  assert.match(look.text(), /فیلترهای فروشگاه/);
  await look.press("مشاهده ۳۱ کالا");

  // Filters that close give the focus back 50 ms later, and wait for the sheet to leave. The browser of the test never ends
  // its exit, so it is taken out here; otherwise that timer runs when the browser of this case is gone.
  document.querySelector("[role=dialog]")?.remove();
  await new Promise((resolve) => setTimeout(resolve, 60));
  await look.close();
});
