import assert from "node:assert/strict";
import test from "node:test";

import { plainText } from "./_plain-text.util";

const paragraph = (text: string) => ({ children: [{ detail: 0, format: 1, text, type: "text", version: 1 }], type: "paragraph", version: 1 });

test("the paragraphs of a rich text become one line of words", () => {
  assert.equal(plainText({ root: { children: [paragraph("برنج هاشمی"), paragraph("ده کیلوگرم")], type: "root" } }), "برنج هاشمی ده کیلوگرم");
});

test("anything that is no rich text has no words", () => {
  for (const value of [null, "متن", {}, { root: null }, { root: { children: [], type: "root" } }]) assert.equal(plainText(value), "");
});
