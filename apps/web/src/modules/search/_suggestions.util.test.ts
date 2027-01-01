import assert from "node:assert/strict";
import test from "node:test";

import {
  createSuggestionCache,
  initialSuggestionStore,
  normalizeSuggestionQuery,
  type ProductCard,
  reduceSuggestions,
  shownResults,
  SUGGESTION_LIFETIME_MS,
  type SuggestionState,
} from "./_suggestions.util";

const item = (id: number) => ({ id, title: `p${id}` }) as unknown as ProductCard;

test("blank, punctuation-only and emoji-only queries normalize to null", () => {
  for (const raw of ["   ", "؟؟", "😀😀", "!!"]) assert.equal(normalizeSuggestionQuery(raw), null);
});

test("a single letter is a search", () => {
  assert.equal(normalizeSuggestionQuery("ک"), "ک");
  assert.equal(normalizeSuggestionQuery(" ک "), "ک");
});

test("the list shows the answer, and the one of before while the next is slow", () => {
  assert.deepEqual(shownResults({ items: [item(1)], query: "یک", status: "ready", total: 9 }), { items: [item(1)], query: "یک", total: 9 });
  assert.deepEqual(shownResults({ query: "یک", status: "empty" }), { items: [], query: "یک", total: 0 });
  assert.deepEqual(shownResults({ previous: [item(1)], previousQuery: "یک", previousTotal: 9, status: "loading" }), { items: [item(1)], query: "یک", total: 9 });
  for (const state of [
    { status: "idle" },
    { query: "یک", status: "error" },
    { previous: [], previousQuery: null, previousTotal: 0, status: "loading" },
  ] as const) assert.equal(shownResults({ ...state } as SuggestionState), null);
});

test("a 250-character query is clamped to 200", () => {
  assert.equal(normalizeSuggestionQuery("ک".repeat(250))?.length, 200);
});

test("a normal query is normalized", () => {
  assert.equal(normalizeSuggestionQuery("  كلاه "), "کلاه");
});

test("a stale response is ignored", () => {
  let store = reduceSuggestions(initialSuggestionStore, { seq: 1, type: "started" });

  store = reduceSuggestions(store, { seq: 2, type: "started" });
  store = reduceSuggestions(store, { items: [item(2)], query: "دو", seq: 2, total: 1, type: "loaded" });
  store = reduceSuggestions(store, { items: [item(1)], query: "یک", seq: 1, total: 1, type: "loaded" });
  store = reduceSuggestions(store, { query: "یک", seq: 1, type: "failed" });

  assert.deepEqual(store.suggestion, { items: [item(2)], query: "دو", status: "ready", total: 1 });
});

test("a response overtaken by a newer started request is ignored", () => {
  let store = reduceSuggestions(initialSuggestionStore, { seq: 1, type: "started" });

  store = reduceSuggestions(store, { seq: 2, type: "started" });
  store = reduceSuggestions(store, { items: [item(1)], query: "یک", seq: 1, total: 1, type: "loaded" });

  assert.equal(store.suggestion.status, "idle");
});

test("slow keeps previous items, empty and error states resolve", () => {
  let store = reduceSuggestions(initialSuggestionStore, { seq: 1, type: "started" });

  store = reduceSuggestions(store, { items: [item(1)], query: "یک", seq: 1, total: 1, type: "loaded" });
  store = reduceSuggestions(store, { seq: 2, type: "started" });
  store = reduceSuggestions(store, { seq: 2, type: "slow" });
  assert.deepEqual(store.suggestion, { previous: [item(1)], previousQuery: "یک", previousTotal: 1, status: "loading" });

  store = reduceSuggestions(store, { items: [], query: "دو", seq: 2, total: 0, type: "loaded" });
  assert.deepEqual(store.suggestion, { query: "دو", status: "empty" });

  store = reduceSuggestions(store, { query: "سه", seq: 3, type: "failed" });
  assert.deepEqual(store.suggestion, { query: "سه", status: "error" });
});

test("a slow load carries the previous query and total, and keeps them across a second slow load", () => {
  let store = reduceSuggestions(initialSuggestionStore, { seq: 1, type: "started" });

  store = reduceSuggestions(store, { items: [item(1), item(2)], query: "کلاه", seq: 1, total: 24, type: "loaded" });
  store = reduceSuggestions(store, { seq: 2, type: "started" });
  store = reduceSuggestions(store, { seq: 2, type: "slow" });
  store = reduceSuggestions(store, { seq: 3, type: "started" });
  store = reduceSuggestions(store, { seq: 3, type: "slow" });
  store = reduceSuggestions(store, { seq: 2, type: "slow" });

  assert.deepEqual(store.suggestion, {
    previous: [item(1), item(2)],
    previousQuery: "کلاه",
    previousTotal: 24,
    status: "loading",
  });
});

test("a slow load from idle has no previous query", () => {
  let store = reduceSuggestions(initialSuggestionStore, { seq: 1, type: "started" });

  store = reduceSuggestions(store, { seq: 1, type: "slow" });

  assert.deepEqual(store.suggestion, { previous: [], previousQuery: null, previousTotal: 0, status: "loading" });
});

test("reset returns to idle and drops in-flight responses", () => {
  let store = reduceSuggestions(initialSuggestionStore, { seq: 1, type: "started" });

  store = reduceSuggestions(store, { seq: 2, type: "reset" });
  store = reduceSuggestions(store, { items: [item(1)], query: "یک", seq: 1, total: 1, type: "loaded" });
  assert.equal(store.suggestion.status, "idle");
});

test("cache evicts the least recently used entry beyond its limit", () => {
  const cache = createSuggestionCache(2);

  cache.set("a", { items: [], total: 0 });
  cache.set("b", { items: [], total: 0 });
  cache.get("a");
  cache.set("c", { items: [], total: 0 });

  assert.ok(cache.get("a"));
  assert.equal(cache.get("b"), undefined);
});

test("the cache forgets an answer after its lifetime, also when it was read in between", () => {
  let now = 0;
  const cache = createSuggestionCache(2, () => now);

  cache.set("a", { items: [], total: 3 });
  now = SUGGESTION_LIFETIME_MS - 1;
  assert.deepEqual(cache.get("a"), { items: [], total: 3 });
  now = SUGGESTION_LIFETIME_MS;
  assert.equal(cache.get("a"), undefined);
});
