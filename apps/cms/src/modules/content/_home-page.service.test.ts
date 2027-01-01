import type { PayloadRequest } from "payload";

import assert from "node:assert/strict";
import test from "node:test";

import { readHomePage } from "./_home-page.service";

/** Reads a page that Payload stores like this, and records the reads. */
async function read(stored: unknown, isPreview = false) {
  const reads: Record<string, unknown>[] = [];
  const req = {
    payload: {
      findGlobal: (args: Record<string, unknown>) => {
        reads.push(args);

        return Promise.resolve(stored);
      },
    },
    url: "https://cms.test/api/x",
  } as unknown as PayloadRequest;

  return { page: await readHomePage(req, { isPreview }), reads };
}

const photo = { alt: "نان", filename: "slide.webp", height: 900, id: 7, width: 1890 };
const emptyPage = { bandText: null, slides: [] };

test("a page that was never saved shows no banner and no band", async () => {
  assert.deepEqual((await read({})).page, emptyPage);
});

test("a visitor gets the banners in the order of staff, without one whose picture is gone", async () => {
  const { page, reads } = await read({
    _status: "published",
    bandText: "ارسال رایگان",
    slides: [{ alt: "نان تازه", image: photo, link: "/shop" }, { alt: "حذف‌شده", image: null }, { alt: "تنقلات", image: photo, link: "" }],
  });

  assert.equal(page.bandText, "ارسال رایگان");
  assert.deepEqual(page.slides.map(({ alt, image, link }) => [alt, image.id, link]), [["نان تازه", 7, "/shop"], ["تنقلات", 7, null]]);
  assert.deepEqual([reads[0]?.overrideAccess, reads[0]?.draft, reads[0]?.depth], [false, false, 1]);
});

test("a page that staff took off the site is empty, also for a caller who may read drafts", async () => {
  assert.deepEqual((await read({ _status: "draft", bandText: "متن", slides: [{ alt: "نان", image: photo }] })).page, emptyPage);
});

test("the preview gets the draft", async () => {
  const { page, reads } = await read({ _status: "draft", bandText: "متن" }, true);

  assert.equal(page.bandText, "متن");
  assert.deepEqual([reads[0]?.overrideAccess, reads[0]?.draft], [true, true]);
});
