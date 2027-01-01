import assert from "node:assert/strict";
import { afterEach, beforeEach, test } from "node:test";

import { Window } from "happy-dom";

import { followSiteBar } from "./_site-bar.util.client";

let page: Window;

beforeEach(() => {
  page = new Window();
  Object.defineProperty(globalThis, "document", { configurable: true, value: page.document });
});

afterEach(async () => {
  // Taken out, not emptied: the tests of other files ask whether there is a document at all.
  Reflect.deleteProperty(globalThis, "document");
  await page.happyDOM.close();
});

function addBar(bottom: number): void {
  const bar = page.document.createElement("div");

  bar.setAttribute("data-site-bar", "");
  bar.getBoundingClientRect = () => ({ bottom }) as ReturnType<typeof bar.getBoundingClientRect>;
  page.document.body.append(bar);
}

const barEnd = () => page.document.documentElement.style.getPropertyValue("--site-bar-end");
const aMoment = () => new Promise((resolve) => setTimeout(resolve, 150));

test("the lowest bar on the screen counts, and a page without one has none", () => {
  const stop = followSiteBar();

  assert.equal(barEnd(), "0px");
  stop();
  // The first row of a phone has scrolled away.
  addBar(-40);
  addBar(76);
  followSiteBar()();
  assert.equal(barEnd(), "76px");
});

test("a bar of the next page is followed until the message is gone", async () => {
  const stop = followSiteBar();

  addBar(70);
  await aMoment();
  assert.equal(barEnd(), "70px");
  stop();
  addBar(200);
  await aMoment();
  assert.equal(barEnd(), "70px");
});
