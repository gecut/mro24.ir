import assert from "node:assert/strict";
import test from "node:test";

import {
  catalogHref,
  nextCatalogState,
  readCatalogAddress,
  readCatalogState,
  serializeCatalogState,
  wholeShop,
} from "./_state.util";

test("round trips a search, an order and explicit zero toman prices", () => {
  const state = readCatalogState(
    new URLSearchParams(
      "min=0&max=900000&sort=price-asc&q=hat",
    ),
  );
  const encoded = serializeCatalogState(state);
  assert.equal(new URLSearchParams(encoded).get("min"), "0");
  assert.deepEqual(readCatalogState(new URLSearchParams(encoded)), state);
});

test("round trips a brand, stock, sale and the popular sort in the agreed URL form", () => {
  const search = "?brand=mihan&inStock=1&onSale=1&sort=popular";
  const state = readCatalogState(new URLSearchParams(search));

  assert.equal(state.brand, "mihan");
  assert.equal(state.inStock, true);
  assert.equal(state.onSale, true);
  assert.equal(state.sort, "popular");
  assert.equal(serializeCatalogState(state).split("&").sort().join("&"), search.split("&").sort().join("&"));
});

test("only 1 turns a flag on, and an absent flag leaves no parameter", () => {
  for (const search of ["inStock=0&onSale=true", "inStock=&onSale=yes", ""]) {
    const state = readCatalogState(new URLSearchParams(search));

    assert.equal(state.inStock, false);
    assert.equal(state.onSale, false);
    assert.equal(serializeCatalogState(state), "");
  }
});

test("rejects malformed numbers and sort, and reads an empty brand as none", () => {
  const state = readCatalogState(
    new URLSearchParams("min=12oops&max=-1&page=1.5&sort=other&brand="),
  );
  assert.equal(state.min, null);
  assert.equal(state.max, null);
  assert.equal(state.page, 1);
  assert.equal(state.sort, "newest");
  assert.equal(state.brand, null);
});

test("does not accept inverted ranges or unsafe prices", () => {
  const inverted = readCatalogState(new URLSearchParams("min=200&max=100"));
  assert.equal(inverted.min, null);
  assert.equal(inverted.max, null);
  assert.equal(
    readCatalogState(new URLSearchParams("min=9007199254740992")).min,
    null,
  );
});

const go = (search: string, action: Parameters<typeof nextCatalogState>[1]) =>
  catalogHref(nextCatalogState(readCatalogState(new URLSearchParams(search)), action));

test("the whole shop and a category have addresses of their own, page by page", () => {
  assert.equal(catalogHref(wholeShop()), "/shop");
  assert.equal(catalogHref(wholeShop({ page: 3 })), "/shop/page/3");
  assert.equal(catalogHref(wholeShop({ category: "hats" })), "/shop/c/hats");
  assert.equal(catalogHref(wholeShop({ category: "hats", page: 2 })), "/shop/c/hats/page/2");
});

test("a Persian category slug is encoded once in the address", () => {
  assert.equal(catalogHref(wholeShop({ category: "کلاه" })), `/shop/c/${encodeURIComponent("کلاه")}`);
  assert.equal(new URLSearchParams(go("category=کلاه", { type: "sort", sort: "price-asc" }).split("?")[1]).get("category"), "کلاه");
});

test("every other view is a result, with all its filters", () => {
  const href = go("category=hats&q=hat&sort=price-desc&brand=red&page=4", { type: "filters", patch: { min: 0, max: 1000 } });
  const [path, search] = href.split("?");
  const query = new URLSearchParams(search);

  assert.equal(path, "/shop/results");
  assert.deepEqual(
    [query.get("category"), query.get("q"), query.get("sort"), query.get("brand"), query.get("min"), query.get("max"), query.get("page")],
    ["hats", "hat", "price-desc", "red", "0", "1000", null],
  );
});

test("taking the last filter off leads back to the place it narrowed", () => {
  assert.equal(go("category=hats&brand=red&page=2", { type: "filters", patch: { brand: null } }), "/shop/c/hats");
  assert.equal(go("inStock=1", { type: "filters", patch: { inStock: false } }), "/shop");
  assert.equal(go("q=hat", { type: "search", query: "" }), "/shop");
});

test("another category keeps the filters, and without filters it is the page of the category", () => {
  assert.equal(go("category=hats", { type: "filters", patch: { category: "bags" } }), "/shop/c/bags");
  assert.equal(go("category=hats&min=5", { type: "filters", patch: { category: "bags" } }), "/shop/results?category=bags&min=5");
  assert.equal(go("category=hats", { type: "filters", patch: { category: null } }), "/shop");
});

test("reset clears every filter and the category, and keeps the order", () => {
  assert.equal(go("category=hats&q=x&min=0&brand=b&inStock=1&onSale=1&page=2", { type: "reset" }), "/shop");
  assert.equal(go("category=hats&sort=price-asc&page=2", { type: "reset" }), "/shop/results?sort=price-asc");
});

test("a page number keeps the filters; an unsafe one is the first page", () => {
  assert.equal(go("brand=a", { type: "page", page: 3 }), "/shop/results?brand=a&page=3");
  assert.equal(go("category=hats", { type: "page", page: 3 }), "/shop/c/hats/page/3");
  assert.equal(go("category=hats&page=3", { type: "page", page: Number.NaN }), "/shop/c/hats");
});

test("clamps a search longer than the catalog contract's 200 characters instead of failing the shop", () => {
  const long = "ک".repeat(250);
  const state = readCatalogState(new URLSearchParams({ q: long }));

  assert.equal(state.q, "ک".repeat(200));
});

test("clamps the search after trimming and never ends it on half of a surrogate pair", () => {
  assert.equal(
    readCatalogState(new URLSearchParams({ q: `   ${"a".repeat(205)}  ` })).q,
    "a".repeat(200),
  );
  assert.equal(
    readCatalogState(new URLSearchParams({ q: `${"a".repeat(199)}🧢` })).q,
    "a".repeat(199),
  );
});

test("the state of an address is the one that made it", () => {
  for (const search of ["", "page=3", "category=کلاه", "category=hats&page=2", "category=hats&brand=a&min=0&page=2", "q=hat&sort=price-asc"]) {
    const state = readCatalogState(new URLSearchParams(search));
    const [pathname = "", query] = catalogHref(state).split("?");

    assert.deepEqual(readCatalogAddress(pathname, new URLSearchParams(query)), state, search);
  }
  assert.deepEqual(readCatalogAddress("/shop/felt-hat", new URLSearchParams()), wholeShop());
});

test("a press that changes nothing keeps the page", () => {
  const search = "q=hat&sort=price-asc&brand=nex&page=3";

  assert.equal(go(search, { sort: "price-asc", type: "sort" }), catalogHref(readCatalogState(new URLSearchParams(search))));
  assert.equal(go(search, { patch: { brand: "nex" }, type: "filters" }), catalogHref(readCatalogState(new URLSearchParams(search))));
  assert.equal(go(search, { query: " hat ", type: "search" }), catalogHref(readCatalogState(new URLSearchParams(search))));
  assert.doesNotMatch(go(search, { sort: "newest", type: "sort" }), /page=/);
});
