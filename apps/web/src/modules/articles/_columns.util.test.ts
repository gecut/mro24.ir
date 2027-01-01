import assert from "node:assert/strict";
import test from "node:test";

import { chunkIntoColumns } from "./_columns.util";

test("a long list stands in columns, the last one with the rest", () => {
  assert.deepEqual(chunkIntoColumns([1, 2, 3, 4, 5], 2), [[1, 2], [3, 4], [5]]);
  assert.deepEqual(chunkIntoColumns([], 2), []);
});
