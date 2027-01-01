import assert from "node:assert/strict";
import test from "node:test";

import { isDrag, slideAfterDrag } from "./_hero-drag.util";

const drag = { count: 3, current: 1, isRtl: true, moved: 0 };

test("a drag to the right leads on in Persian, and to the left in a language from the left", () => {
  assert.equal(slideAfterDrag({ ...drag, moved: 60 }), 2);
  assert.equal(slideAfterDrag({ ...drag, moved: -60 }), 0);
  assert.equal(slideAfterDrag({ ...drag, isRtl: false, moved: 60 }), 0);
});

test("a short drag falls back, and the first and the last slide have nothing beyond them", () => {
  assert.equal(slideAfterDrag({ ...drag, moved: 45 }), 1);
  assert.equal(slideAfterDrag({ ...drag, current: 2, moved: 90 }), 2);
  assert.equal(slideAfterDrag({ ...drag, current: 0, moved: -90 }), 0);
});

test("a press that trembles still opens the link", () => {
  assert.deepEqual([0, -6, 7, -40].map(isDrag), [false, false, true, true]);
});
