import assert from "node:assert/strict";
import test from "node:test";

import { homePageEntity } from "./home-page.entity";

const { fields, } = homePageEntity;

test("the sentence of the band is optional and short", () => {
  assert.equal(fields.bandText.schema.safeParse(null).success, true);
  assert.equal(fields.bandText.schema.safeParse("ا".repeat(81)).success, false);
});

test("a slide needs a photo and its text; the link is optional", () => {
  const slide = { alt: "تخفیف لبنیات", image: 1, link: null, };
  const accepts = (changes: object) => fields.slides.schema.safeParse([{ ...slide, ...changes, }]).success;

  assert.equal(accepts({}), true);
  assert.equal(accepts({ alt: "", }), false);
  assert.equal(accepts({ image: null, }), false);
  for (const link of ["/shop", "/", "https://example.com/a?b=1"]) assert.equal(accepts({ link, }), true, link);
  for (const link of ["shop", "//example.com", "http://example.com", "javascript:alert(1)", "/a b"]) assert.equal(accepts({ link, }), false, link);
});

test("the hero holds at most eight slides", () => {
  const slides = (count: number) => Array.from({ length: count, }, () => ({ alt: "بنر", image: 1, link: null, }));

  assert.equal(fields.slides.schema.safeParse(slides(8)).success, true);
  assert.equal(fields.slides.schema.safeParse(slides(9)).success, false);
});
