import assert from "node:assert/strict";
import test from "node:test";

import { jumpToResults } from "./_results-place.util";

test("a top above the end of the bar asks for a jump that leaves it 12 px below the bar", () => {
  assert.equal(jumpToResults(-431, 76), -519);
  assert.equal(jumpToResults(75, 76), -13);
});

test("a top that the visitor sees keeps the place", () => {
  assert.equal(jumpToResults(76, 76), null);
  assert.equal(jumpToResults(400, 70), null);
});
