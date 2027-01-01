import type { Payload } from "payload";

import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import test from "node:test";

import { parse } from "csv-parse/sync";

import type { PlanPreview } from "./plan.types";

import { createFixtureCustomer, createFixtureVariant } from "../../../test/commerce-fixtures";
import { integrationPayload } from "../../../test/integration";
import { requestAsStaff } from "../../../test/rest";

const payload = await integrationPayload();

if (!payload) {
  test.skip("TEST_DATABASE_URL is not set", () => {});
} else {
  const database: Payload = payload;
  const { relationId } = await import("@/shared/lib");
  const employee = await requestAsStaff(database, "employee");
  const admin = await requestAsStaff(database, "admin");

  type Request = typeof employee;
  type Rows = Record<string, string>[];

  const PRICE = "قیمت فروش (تومان)";
  const json = { "content-type": "application/json", };

  const download = (request: Request, collection: string, ids?: number[]) => request("exports/download", {
    body: JSON.stringify({ collection, where: ids ? { id: { in: ids, }, } : {}, }),
    headers: json,
    method: "POST",
  });

  /** What a person sees in the file, with the mark of the texts still on. */
  async function exported(collection: string, ids: number[], request = employee): Promise<Rows> {
    const response = await download(request, collection, ids);

    assert.equal(response.status, 200);

    return parse(Buffer.from(await response.arrayBuffer()), { bom: true, columns: true, });
  }

  function toFile(rows: Rows): File {
    const headings = Object.keys(rows[0] ?? {});
    const line = (cells: string[]) => cells.map((cell) => `"${cell.replaceAll('"', '""')}"`).join(",");

    // As the spreadsheet program of Windows names it.
    return new File([[line(headings), ...rows.map((row) => line(headings.map((heading) => row[heading] ?? "")))].join("\r\n")], "list.csv", {
      type: "application/vnd.ms-excel",
    });
  }

  async function check(collection: string, rows: Rows, request = employee): Promise<PlanPreview> {
    const response = await request(`imports/check?collection=${collection}`, {
      body: await toFile(rows).arrayBuffer(),
      headers: { "content-type": "text/csv", },
      method: "POST",
    });

    return await response.json() as PlanPreview;
  }

  async function send(collection: string, rows: Rows, confirmation: null | string, request = employee) {
    const body = new FormData();

    body.set("file", toFile(rows));
    body.set("_payload", JSON.stringify({ collectionSlug: collection, confirmation, }));
    const response = await request("imports", { body, method: "POST", });
    const answer = await response.json() as { doc?: { changes: unknown; createdCount: number; importedBy: string; updatedCount: number }; errors?: { message: string }[] };

    return { ...answer, message: answer.errors?.[0]?.message ?? "", status: response.status, };
  }

  const variantOf = (id: number) => database.findByID({ collection: "product-variants", depth: 0, id, overrideAccess: true, });
  const productOf = (id: number) => database.findByID({ collection: "products", depth: 0, id, overrideAccess: true, });

  test("prices go out, change in the file and come back; what was not touched stays", async () => {
    const [first, second] = [
      await createFixtureVariant(database, { published: true, stockQuantity: 9, variant: { barcodes: ["6260001112223"], }, }),
      await createFixtureVariant(database, { stockQuantity: 5, }),
    ];
    const rows = await exported("product-variants", [first.id, second.id]);

    assert.equal(rows.length, 2);
    assert.equal(rows[0]?.["بارکدها"], "'6260001112223");
    // A sale between the export and the import.
    await database.update({ collection: "product-variants", data: { stockQuantity: 2, }, id: first.id, overrideAccess: true, });
    const edited = rows.map((row, index) => (index === 0 ? { ...row, [PRICE]: "۱۲۰٬۰۰۰", } : row));
    const preview = await check("product-variants", edited);

    assert.deepEqual(preview.problems, []);
    assert.equal(preview.unchanged, 1);
    assert.match(preview.rows[0]?.name ?? "", /^.+، پیش‌فرض$/u);
    assert.deepEqual(preview.rows.map(({ changes, id }) => ({ changes, id })), [
      { changes: [{ column: PRICE, from: "100000", to: "120000", }], id: first.id, }
    ]);
    assert.equal((await variantOf(first.id)).price, 100_000, "the preview writes nothing");
    const saved = await send("product-variants", edited, preview.confirmation);

    assert.equal(saved.status, 201, saved.message);
    assert.deepEqual([saved.doc?.updatedCount, saved.doc?.createdCount, saved.doc?.importedBy], [1, 0, "کارمند آزمایشی"]);
    const stored = await variantOf(first.id);

    assert.deepEqual([stored.price, stored.stockQuantity, stored.barcodes], [120_000, 2, ["6260001112223"]]);
    assert.equal((await variantOf(second.id)).price, 100_000);
  });

  test("a product gets another name, brand and category, and a new one is added as a draft", async () => {
    const suffix = randomUUID();
    const product = relationId((await createFixtureVariant(database, { published: true, stockQuantity: 1, })).product);
    const shared = { data: { slug: `new-${suffix}`, slugLock: false, title: "تازه", }, overrideAccess: true, } as const;

    await database.create({ collection: "brands", ...shared, });
    await database.create({ collection: "categories", ...shared, });
    const rows = await exported("products", [product]);
    const edited: Rows = [
      {
        ...rows[0],
        "برند (لینک صفحه)": shared.data.slug,
        "دسته‌بندی‌ها (لینک صفحه)": shared.data.slug,
        "نام محصول": "نام بهتر",
      },
      { "لینک صفحه": `made-${suffix}`, "نام محصول": "محصول تازه", "دسته‌بندی‌ها (لینک صفحه)": shared.data.slug, "وضعیت": "پیش‌نویس", },
    ];
    const preview = await check("products", edited);

    assert.deepEqual(preview.problems, []);
    const saved = await send("products", edited, preview.confirmation);

    assert.equal(saved.status, 201, saved.message);
    const [changed = {}] = await exported("products", [product]);

    assert.equal(changed["نام محصول"], "نام بهتر");
    assert.equal(changed["برند (لینک صفحه)"], shared.data.slug);
    assert.equal(changed["دسته‌بندی‌ها (لینک صفحه)"], shared.data.slug);
    assert.equal((await productOf(product)).status, "published");
    const { docs: [made] } = await database.find({
      collection: "products", overrideAccess: true, where: { slug: { equals: `made-${suffix}`, }, },
    });

    assert.deepEqual([made?.title, made?.status, made?.categories?.docs?.length], ["محصول تازه", "draft", 1]);
  });

  test("one row that the shop refuses leaves every row as it was", async () => {
    const [first, second] = [
      await createFixtureVariant(database, { stockQuantity: 1, }),
      await createFixtureVariant(database, { stockQuantity: 1, }),
    ];
    const rows = await exported("product-variants", [first.id, second.id]);
    // A sale without its dates passes the check of the cells; the rule of the model refuses it.
    const edited = rows.map((row, index) => ({ ...row, [PRICE]: "5000", ...(index === 1 ? { "قیمت حراج (تومان)": "10", } : {}), }));
    const preview = await check("product-variants", edited);
    const files = await database.count({ collection: "imports", overrideAccess: true, });
    const saved = await send("product-variants", edited, preview.confirmation);

    assert.equal(saved.status, 400);
    assert.match(saved.message, /^هیچ تغییری ثبت نشد. ردیف 3/u);
    assert.equal((await variantOf(first.id)).price, 100_000);
    assert.equal((await database.count({ collection: "imports", overrideAccess: true, })).totalDocs, files.totalDocs);
  });

  test("a wrong file, a stale preview and a save without a preview write nothing", async () => {
    const variant = await createFixtureVariant(database, { stockQuantity: 10, });
    const [row = {}] = await exported("product-variants", [variant.id]);
    const wrong = [{ ...row, [PRICE]: "abc", }];
    const good = [{ ...row, [PRICE]: "7000", }];

    assert.equal((await check("product-variants", wrong)).confirmation, null);
    assert.equal((await send("product-variants", wrong, null)).status, 400);
    assert.match((await check("products", good)).problems[0]?.message ?? "", /شناخته نشد/u);
    assert.equal((await send("product-variants", good, null)).status, 409);
    const { confirmation } = await check("product-variants", good);

    assert.equal((await send("product-variants", [{ ...row, [PRICE]: "1", }], confirmation)).status, 409);
    await database.update({ collection: "product-variants", data: { price: 8000, }, id: variant.id, overrideAccess: true, });
    assert.match((await send("product-variants", good, confirmation)).message, /عوض شده/u);
    assert.equal((await variantOf(variant.id)).price, 8000);
  });

  test("personal data leaves only for an admin, and nothing for anybody else", async () => {
    const customer = await createFixtureCustomer(database);

    assert.equal((await download(employee, "customers")).status, 403);
    assert.equal((await download(employee, "orders")).status, 403);
    for (const collection of ["staff", "service-accounts", "payments", "carts"]) {
      assert.equal((await download(admin, collection)).status, 403);
    }
    const [row = {}] = await exported("customers", [customer.id], admin);

    assert.deepEqual(Object.keys(row), ["شماره موبایل", "نام", "نام خانوادگی", "ایمیل", "وضعیت", "عضویت"]);
    assert.equal((await admin("imports/check?collection=customers", { body: "a", method: "POST", })).status, 403);
    const { default: config } = await import("../../payload.config");
    const { handleEndpoints } = await import("payload");

    for (const path of ["exports/download", "imports/check?collection=products", "imports/preview-data", "exports/export-preview"]) {
      const { status } = await handleEndpoints({
        config,
        request: new Request(`http://localhost:3001/api/${path}`, { body: JSON.stringify({ collection: "products", }), headers: json, method: "POST", }),
      });

      assert.ok(status === 403 || status === 404, `${path} answered ${status}`);
    }
  });
}
