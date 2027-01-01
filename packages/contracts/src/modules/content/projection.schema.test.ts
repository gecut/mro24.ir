import assert from "node:assert/strict";
import test from "node:test";

import { contactInfoProjectionSchema, homePageProjectionSchema } from "./projection.schema";

test("a home page without banners and without a sentence is a page", () => {
  assert.equal(homePageProjectionSchema.safeParse({ bandText: null, slides: [], }).success, true);
});

test("a contact detail that staff left empty is null, and the panel of the contact page needs a title", () => {
  const empty = { address: null, email: null, hours: null, mobile: null, phone: null, promo: null, };

  assert.equal(contactInfoProjectionSchema.safeParse(empty).success, true);
  assert.equal(contactInfoProjectionSchema.safeParse({ ...empty, promo: { text: null, title: "", }, }).success, false);
});
