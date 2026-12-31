import assert from "node:assert/strict";
import test from "node:test";

import { isPlainClick, listedPages } from "./_pagination.util";

test("every page has its number while they fit in the row", () => {
  assert.deepEqual(listedPages(1, 3), [1, 2, 3]);
  assert.deepEqual(listedPages(5, 8), [1, 2, 3, 4, 5, 6, 7, 8]);
});

test("a long list keeps the first, the last, the current page and its neighbours, with gaps", () => {
  assert.deepEqual(listedPages(5, 10), [1, null, 4, 5, 6, null, 10]);
  assert.deepEqual(listedPages(1, 9), [1, 2, null, 9]);
  assert.deepEqual(listedPages(9, 9), [1, null, 8, 9]);
});

test("only a plain primary click is taken from the browser", () => {
  const click = { altKey: false, button: 0, ctrlKey: false, metaKey: false, shiftKey: false };

  assert.equal(isPlainClick(click), true);
  for (const other of [{ altKey: true }, { button: 1 }, { ctrlKey: true }, { metaKey: true }, { shiftKey: true }]) {
    assert.equal(isPlainClick({ ...click, ...other }), false);
  }
});
