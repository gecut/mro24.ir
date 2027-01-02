import assert from "node:assert/strict";
import test from "node:test";

import { jumpToResults } from "./_results-place.util";

test("a turned page is shown from its top, 12 px below the bar", () => {
  assert.equal(jumpToResults({ barEnd: 76, bottom: 900, top: -431, turnsPage: true }), -519);
  assert.equal(jumpToResults({ barEnd: 76, bottom: 900, top: 75, turnsPage: true }), -13);
});

test("another press goes to the top only when nothing of the new results can be seen", () => {
  assert.equal(jumpToResults({ barEnd: 70, bottom: -200, top: -518, turnsPage: false }), -600);
  assert.equal(jumpToResults({ barEnd: 70, bottom: 70, top: -400, turnsPage: false }), -482);
});

test("the place stays while the visitor sees the top of a page, or anything of the other results", () => {
  assert.equal(jumpToResults({ barEnd: 76, bottom: 900, top: 76, turnsPage: true }), null);
  assert.equal(jumpToResults({ barEnd: 70, bottom: 71, top: -468, turnsPage: false }), null);
  assert.equal(jumpToResults({ barEnd: 70, bottom: 900, top: 400, turnsPage: false }), null);
});
