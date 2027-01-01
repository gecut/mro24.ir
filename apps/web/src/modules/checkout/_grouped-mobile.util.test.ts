import assert from "node:assert/strict";
import test from "node:test";

import { groupedMobile } from "./_grouped-mobile.util";

test("a number of the API is shown in groups with Persian digits", () => {
  assert.equal(groupedMobile("+989123456789"), "۰۹۱۲ ۳۴۵ ۶۷۸۹");
});
