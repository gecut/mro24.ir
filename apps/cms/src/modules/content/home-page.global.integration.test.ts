import type { BuildFormStateArgs, Payload, PayloadRequest } from "payload";

import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import test, { after } from "node:test";

import { sql } from "@payloadcms/db-postgres";
import { buildFormState } from "@payloadcms/ui/utilities/buildFormState";
import { createLocalReq, handleEndpoints, initTransaction, killTransaction, ValidationError } from "payload";

import { createFixtureStaff, fixtureStaffUser } from "../../../test/commerce-fixtures";
import { integrationPayload } from "../../../test/integration";

const payload = await integrationPayload();

if (!payload) {
  test.skip("TEST_DATABASE_URL is not set", () => {});
} else {
  const database: Payload = payload;
  const context = { skipRevalidate: true } as const;
  const slug = "home-page";
  const { default: config } = await import("@/payload.config");

  /** The page has one row and its versions, so every case starts as a shop that never saved the page. */
  const clear = async () => {
    await database.db.deleteVersions({ globalSlug: slug, where: {} } as never);
    await database.db.drizzle.execute(sql`DELETE FROM home_page`);
  };

  const madeMedia: number[] = [];
  /** A photo of this size. The rule reads the stored numbers, so the row needs no file. */
  const createPhoto = async (size: { height?: number; width?: number }) => {
    const photo = await database.db.create({
      collection: "media",
      data: { alt: "تصویر آزمایشی", filename: `fixture-${randomUUID()}.webp`, mimeType: "image/webp", ...size },
    });

    madeMedia.push(Number(photo.id));

    return Number(photo.id);
  };

  const saveDraft = (bandText: string) => (
    database.updateGlobal({ context, data: { bandText }, draft: true, overrideAccess: true, slug })
  );
  const publish = (bandText: string) => (
    database.updateGlobal({ context, data: { _status: "published", bandText }, overrideAccess: true, slug })
  );
  const readAsVisitor = () => database.findGlobal({ draft: true, overrideAccess: false, slug });
  const get = async (path: string) => {
    const response = await handleEndpoints({ config, request: new Request(`http://localhost:3000/api/globals/${path}`) });

    return { body: await response.json() as Record<string, unknown>, status: response.status };
  };

  after(async () => {
    await clear();
    await database.db.deleteMany({ collection: "media", where: { id: { in: madeMedia } } });
  });

  test("a visitor who asks for the draft gets nothing while the page was never published", async () => {
    await clear();
    await saveDraft("compact");

    assert.deepEqual(await readAsVisitor(), {});
    assert.deepEqual(await get(`${slug}?draft=true`), { body: {}, status: 200 });
  });

  test("a visitor who asks for the draft gets the published page while a newer draft waits", async () => {
    await clear();
    await publish("full");
    await saveDraft("compact");

    const local = await readAsVisitor();
    const rest = await get(`${slug}?draft=true`);

    assert.deepEqual([local._status, local.bandText], ["published", "full"]);
    assert.deepEqual([rest.status, rest.body._status, rest.body.bandText], [200, "published", "full"]);
  });

  test("staff get the newer draft", async () => {
    await clear();
    await publish("full");
    await saveDraft("compact");
    const staff = await createFixtureStaff(database, "employee");
    const req = await createLocalReq({ user: { ...staff, collection: "staff" } }, database);
    const page = await database.findGlobal({ draft: true, overrideAccess: false, req, slug });

    assert.deepEqual([page._status, page.bandText], ["draft", "compact"]);
    await database.delete({ collection: "staff", context, id: staff.id, overrideAccess: true });
  });

  test("the versions of the page are only for staff", async () => {
    await clear();
    await publish("full");

    await assert.rejects(database.findGlobalVersions({ overrideAccess: false, slug }), { status: 403 });
    assert.equal((await get(`${slug}/versions`)).status, 403);
  });

  const saves = {
    "a draft": { draft: true },
    "an automatic save": { autosave: true, draft: true },
    "a publish": {},
  } as const;

  /** The path and the sentence of the refusal, or null when the page was saved. */
  const refusalOf = async (kind: keyof typeof saves, data: Record<string, unknown>) => {
    const _status = kind === "a publish" ? "published" : "draft";

    try {
      await database.updateGlobal({ context, data: { _status, ...data }, overrideAccess: true, slug, ...saves[kind] });

      return null;
    } catch (error) {
      assert.ok(error instanceof ValidationError);

      return error.data.errors.map(({ message, path }) => ({ message, path }));
    }
  };

  for (const kind of Object.keys(saves) as (keyof typeof saves)[]) {
    test(`${kind} refuses a slide whose photo has the wrong size`, async () => {
      await clear();
      const slide = (image: number) => ({ slides: [{ alt: "لبنیات", image }] });

      assert.deepEqual((await refusalOf(kind, slide(await createPhoto({ height: 1200, width: 900 }))))?.map(({ path }) => path), [
        "slides.0.image",
      ]);
      assert.equal(await refusalOf(kind, slide(await createPhoto({ height: 900, width: 1890 }))), null);
    });
  }

  const slideWith = (image: number) => ({ slides: [{ alt: "لبنیات", image }] });

  test("a photo without a known size is refused, and a refusal names both sizes", async () => {
    await clear();
    const messageFor = async (size: { height?: number; width?: number }) => (
      (await refusalOf("a draft", slideWith(await createPhoto(size))))?.map(({ message }) => message)
    );

    assert.deepEqual(await messageFor({}), ["اندازه این تصویر معلوم نیست. تصویر دیگری انتخاب کنید."]);
    assert.deepEqual(await messageFor({ height: 1200, width: 900 }), [
      "اندازه این تصویر ۹۰۰ در ۱۲۰۰ است و برای بنر مناسب نیست. تصویری با اندازه ۱۸۹۰ در ۹۰۰ انتخاب کنید.",
    ]);
  });

  test("the photo of a banner is read in the transaction of the save", async () => {
    await clear();
    const req = await createLocalReq({ context }, database);
    const transactionID = await initTransaction(req);

    assert.ok(transactionID);
    try {
      const photo = await database.db.create({
        collection: "media",
        data: { alt: "تصویر", filename: `fixture-${randomUUID()}.webp`, height: 900, mimeType: "image/webp", width: 1890 },
        req,
      });
      const page = await database.updateGlobal({ data: slideWith(Number(photo.id)), depth: 0, draft: true, req, slug });

      assert.equal(page.slides?.[0]?.image, photo.id);
    } finally {
      await killTransaction(req);
    }
  });

  const staffReq = () => createLocalReq({ context, user: fixtureStaffUser("employee") as unknown as NonNullable<PayloadRequest["user"]> }, database);

  test("the form marks a wrong photo after each change, as the panel sends it", async () => {
    await clear();
    const req = await staffReq();
    const formOf = async (sent: Pick<BuildFormStateArgs, "data" | "formState">) => (await buildFormState({
      docPermissions: { fields: true, read: true, update: true },
      docPreferences: { fields: {} },
      globalSlug: slug,
      mockRSCs: true,
      operation: "update",
      renderAllFields: false,
      req,
      schemaPath: slug,
      skipValidation: false,
      ...sent,
    })).state;
    /** Opens the form with this page and sends its fields back, which is what every change does. */
    const changed = async (data: Record<string, unknown>) => (
      formOf({ formState: await formOf({ data }) })
    );
    // A field without a fault has no mark.
    const good = (await changed(slideWith(await createPhoto({ height: 600, width: 1260 }))))["slides.0.image"];
    const wrong = (await changed(slideWith(await createPhoto({ height: 720, width: 1080 }))))["slides.0.image"];

    assert.equal(good?.valid ?? true, true);
    assert.deepEqual([wrong?.valid, wrong?.errorMessage], [
      false,
      "اندازه این تصویر ۱۰۸۰ در ۷۲۰ است و برای بنر مناسب نیست. تصویری با اندازه ۱۸۹۰ در ۹۰۰ انتخاب کنید.",
    ]);
  });
}
