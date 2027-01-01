import assert from "node:assert/strict";
import test from "node:test";

import { articleDate } from "./_date.util";

test("the day of an article reads in Persian numbers", () => {
  assert.equal(articleDate("2026-12-02T10:00:00.000Z"), "۱۴۰۵/۰۹/۱۱");
  assert.equal(articleDate(null), "");
});
