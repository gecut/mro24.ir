import assert from "node:assert/strict";
import test from "node:test";

import { recipientNameOf } from "./recipient-name.util";

test("the first word is the first name and the rest is the family name", () => {
  assert.deepEqual(recipientNameOf("  علی   رضایی نژاد "), { firstName: "علی", lastName: "رضایی نژاد" });
});

test("a name without a family name, and one that the shop refuses, is none", () => {
  for (const input of ["", "  ", "علی", `علی ${"ن".repeat(101)}`]) assert.equal(recipientNameOf(input), null);
});
