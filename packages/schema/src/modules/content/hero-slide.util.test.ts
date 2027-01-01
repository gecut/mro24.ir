import assert from "node:assert/strict";
import test from "node:test";

import { heroSlideProblem } from "./hero-slide.util";

test("a banner of the right shape is accepted, also a smaller one", () => {
  assert.equal(heroSlideProblem({ height: 900, width: 1890, }), null);
  assert.equal(heroSlideProblem({ height: 600, width: 1260, }), null);
});

test("a banner that would be cut or blurred is refused with both sizes", () => {
  assert.equal(
    heroSlideProblem({ height: 1200, width: 900, }),
    "اندازه این تصویر ۹۰۰ در ۱۲۰۰ است و برای بنر مناسب نیست. تصویری با اندازه ۱۸۹۰ در ۹۰۰ انتخاب کنید.",
  );
  assert.notEqual(heroSlideProblem({ height: 300, width: 630, }), null);
});
