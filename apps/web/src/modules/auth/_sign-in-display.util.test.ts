import assert from "node:assert/strict";
import test from "node:test";

import { countdown, groupedPhone } from "./_sign-in-display.util";

test("a mobile number stands in groups, also while it is typed", () => {
  assert.equal(groupedPhone("09123456789"), "۰۹۱۲ ۳۴۵ ۶۷۸۹");
  assert.equal(groupedPhone("0912"), "۰۹۱۲");
  assert.equal(groupedPhone("09123"), "۰۹۱۲ ۳");
  assert.equal(groupedPhone(""), "");
});

test("the wait for another code reads as minutes and seconds", () => {
  assert.equal(countdown(60), "۰۱:۰۰");
  assert.equal(countdown(5), "۰۰:۰۵");
});
