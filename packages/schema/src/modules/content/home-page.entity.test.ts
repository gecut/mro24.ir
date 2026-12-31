import assert from "node:assert/strict";
import test from "node:test";

import { homePageEntity } from "./home-page.entity";
import { homeSectionKeys, homeSections } from "./home-sections.constants";
import { defaultHomeSections } from "./home-sections.service";

const { fields, } = homePageEntity;

test("the global stores the default page", () => {
  assert.equal(fields.sections.schema.safeParse(defaultHomeSections).success, true);
});

test("the global can store every variant of every section", () => {
  const rows = homeSectionKeys.flatMap((key) => homeSections[key].variants.map((variant) => ({ key, variant, visible: true, })));

  assert.equal(fields.sections.schema.safeParse(rows).success, true);
});

test("the global knows no other section, variant or hero", () => {
  assert.equal(fields.sections.schema.safeParse([{ key: "reviews", variant: "grid", visible: true, }]).success, false);
  assert.equal(fields.sections.schema.safeParse([{ key: "about", variant: "wall", visible: true, }]).success, false);
  assert.equal(fields.heroVariant.schema.safeParse("compact").success, true);
  assert.equal(fields.heroVariant.schema.safeParse("hidden").success, false);
});

test("the banner photo is optional", () => {
  assert.equal(fields.bannerImage.schema.safeParse(null).success, true);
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
