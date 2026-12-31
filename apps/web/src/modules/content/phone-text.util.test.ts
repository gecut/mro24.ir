import assert from "node:assert/strict";
import test from "node:test";

import { phoneHref, phoneText } from "./phone-text.util";

test("a phone number reads in Persian digits and calls without its spaces and dashes", () => {
  assert.equal(phoneText("021-000 00000"), "۰۲۱-۰۰۰ ۰۰۰۰۰");
  assert.equal(phoneHref("021-000 00000"), "tel:02100000000");
  assert.equal(phoneHref("+98 912 000 0000"), "tel:+989120000000");
});
