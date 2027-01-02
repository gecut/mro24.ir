import type { ContextType } from "react";

import assert from "node:assert/strict";
import test from "node:test";

import { runLook } from "@test/run-look";

import { ListingResults } from "./_listing-results.comp.client";
import { CatalogListingContext } from "./listing.feature.client";

for (const pending of [true, false]) {
  test(`the results say ${pending ? "that a press is on its way" : "nothing while nothing is on its way"}`, async () => {
    const value = { pending } as NonNullable<ContextType<typeof CatalogListingContext>>;
    const look = await runLook(
      <CatalogListingContext value={value}>
        <ListingResults><p>محصولات</p></ListingResults>
      </CatalogListingContext>,
    );
    const results = document.querySelector('[data-focus-key="results"]');

    assert.ok(results);
    assert.equal(results.getAttribute("aria-busy"), String(pending));
    assert.equal(results.getAttribute("tabindex"), "-1");
    assert.match(results.textContent, /محصولات/);
    await look.close();
  });
}
