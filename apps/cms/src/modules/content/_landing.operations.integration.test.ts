import type { Payload } from "payload";

import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import test, { after } from "node:test";

import { sql } from "@payloadcms/db-postgres";
import { cmsOperations } from "@repo/contracts/cms";
import { createLocalReq } from "payload";

import { fixtureOperationErrors } from "../../../test/commerce-fixtures";
import { integrationPayload } from "../../../test/integration";

const payload = await integrationPayload();

if (!payload) {
  test.skip("TEST_DATABASE_URL is not set", () => {});
} else {
  const database: Payload = payload;
  const context = { skipRevalidate: true } as const;
  const slug = "home-page";
  const { cmsEnv } = await import("@/shared/lib");
  const { createPreviewToken } = await import("./_preview-token.service");
  const { getLanding } = await import("./_landing.operations");
  const made: number[] = [];

  const clear = async () => {
    await database.db.deleteVersions({ globalSlug: slug, where: {} } as never);
    await database.db.drizzle.execute(sql`DELETE FROM home_page`);
  };

  after(async () => {
    await clear();
    await database.db.deleteMany({ collection: "media", where: { id: { in: made } } });
  });

  const landing = async (previewToken?: string) => {
    const req = await createLocalReq({ context }, database);

    (req as { url?: string }).url = "http://localhost:3000/api/commerce/content/getLanding";
    const result = await getLanding({
      errors: fixtureOperationErrors,
      input: previewToken === undefined ? {} : { previewToken },
      operation: undefined as never,
      req,
    });

    // What the CMS sends is what its contract says, and no more.
    return cmsOperations.content.getLanding.output.strict().parse(result);
  };

  const createPhoto = async (size = { height: 900, width: 1890 }) => {
    const photo = await database.db.create({
      collection: "media",
      data: { alt: "تصویر", filename: `fixture-${randomUUID()}.webp`, mimeType: "image/webp", ...size },
    });

    made.push(Number(photo.id));

    return Number(photo.id);
  };

  test("the home page brings its own content only: the frame around it comes with getSiteChrome", async () => {
    assert.deepEqual(
      Object.keys(await landing()).toSorted(),
      ["bestSellers", "categories", "faqs", "firstShelf", "home", "latestArticles", "offers", "testimonials"],
    );
  });

  test("a visitor gets the published page, and only a valid token gets the draft", async () => {
    await clear();
    const image = await createPhoto();

    await database.updateGlobal({ context, data: { _status: "published", bandText: "متن سایت" }, overrideAccess: true, slug });
    await database.updateGlobal({
      context,
      data: { bandText: "متن تازه", slides: [{ alt: "نان", image }] },
      draft: true,
      overrideAccess: true,
      slug,
    });
    const token = createPreviewToken({ now: Date.now(), secret: cmsEnv.payloadSecret });

    assert.deepEqual((await landing()).home, { bandText: "متن سایت", slides: [] });
    const { home } = await landing(token);

    assert.deepEqual([home.bandText, home.slides.map((slide) => slide.image.id)], ["متن تازه", [image]]);
    const oldToken = createPreviewToken({ now: Date.now() - 61 * 60_000, secret: cmsEnv.payloadSecret });

    for (const refused of [oldToken, "not-a-token", `${token}x`, ""]) {
      await assert.rejects(landing(refused), { code: "FORBIDDEN" });
    }
  });

  test("the slides come in the order of the staff, and one whose picture is gone is left out", async () => {
    await clear();
    const [first, gone, last] = [await createPhoto(), await createPhoto(), await createPhoto()];

    await database.updateGlobal({
      context,
      data: {
        _status: "published",
        slides: [
          { alt: "لبنیات تازه", image: last, link: "/shop/c/dairy" },
          { alt: "حذف‌شده", image: gone },
          { alt: "تنقلات", image: first, link: "" },
        ],
      },
      overrideAccess: true,
      slug,
    });
    await database.db.deleteOne({ collection: "media", where: { id: { equals: gone } } });
    const { slides } = (await landing()).home;

    assert.deepEqual(slides.map(({ alt, image, link }) => [alt, image.id, link]), [
      ["لبنیات تازه", last, "/shop/c/dairy"],
      ["تنقلات", first, null],
    ]);
  });

  test("a page that was only saved as a draft is empty for visitors", async () => {
    await clear();
    await database.updateGlobal({ context, data: { bandText: "پیش‌نویس" }, draft: true, overrideAccess: true, slug });

    assert.deepEqual((await landing()).home, { bandText: null, slides: [] });
  });
}
