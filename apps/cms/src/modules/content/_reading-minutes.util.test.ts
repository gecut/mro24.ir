import assert from "node:assert/strict";
import test from "node:test";

import { readingMinutes } from "./_reading-minutes.util";

const article = (words: number) => ({
  root: { children: [{ children: [{ text: "کلمه ".repeat(words) }], type: "paragraph" }], type: "root" },
});

test("an article takes a minute for each two hundred words, and at least one", () => {
  assert.equal(readingMinutes(article(1_000)), 5);
  assert.equal(readingMinutes(article(20)), 1);
  assert.equal(readingMinutes(null), 1);
});
