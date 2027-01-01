import type { Payload, Where } from "payload";

import assert from "node:assert/strict";
import { randomInt } from "node:crypto";
import test from "node:test";

import { cmsOperations } from "@repo/contracts/cms";
import { createLocalReq } from "payload";
import * as z from "zod";

import { toPersianDigits } from "@nexload-sdk/persian/digits";

import { createFixtureVariant, fixtureOperationErrors, fixtureServiceUser, fixtureStaffUser } from "../../../test/commerce-fixtures";
import { integrationPayload } from "../../../test/integration";

const payload = await integrationPayload();

if (!payload) {
  test.skip("TEST_DATABASE_URL is not set", () => {});
} else {
  const database: Payload = payload;
  const { listSearchFields } = await import("@/shared/lib/list-search.util");
  const { productPageAt } = await import("./_product-page.operations");
  const { loadProductCards } = await import("./_product-cards.service");
  const token = String(randomInt(100_000, 999_999));
  const barcode = `6260${token}001`;
  const variant = await createFixtureVariant(database, {
    product: { title: `کیک یزدی ${token}` },
    published: true,
    stockQuantity: 2,
    variant: { barcodes: [barcode, `6260${token}002`] },
  });
  const productId = typeof variant.product === "number" ? variant.product : variant.product.id;

  await database.db.updateOne({
    collection: "products",
    data: { source: { group: "خشکبار", importedAt: new Date().toISOString(), name: `كيك يزدي ${token}`, unit: "عدد" } },
    id: productId,
    req: await createLocalReq({}, database),
  });

  /** The query that the list of the panel sends for a typed text. */
  const listQuery = (collection: "product-variants" | "products", text: string): Where => ({
    or: listSearchFields[collection].map((field) => ({ [field]: { like: text } })),
  });
  const search = async (collection: "product-variants" | "products", text: string) => (await database.find({
    collection,
    depth: 0,
    overrideAccess: false,
    user: fixtureStaffUser("employee") as never,
    where: listQuery(collection, text),
  })).docs.map(({ id }) => id);

  const typed = {
    "a barcode": barcode,
    "a barcode with Persian digits": toPersianDigits(barcode),
    "a barcode with an invisible mark": `\u200E${barcode}\u202C`,
    "a name with Arabic letters and Persian digits": `كيك يزدي ${toPersianDigits(token)}`,
    "the code of the warehouse": variant.sku,
    "the second barcode": `6260${token}002`,
    "the words in another order": `${token} کیک`,
  };

  for (const [name, text] of Object.entries(typed)) {
    test(`staff find a product and its model by ${name}`, async () => {
      assert.deepEqual(await search("products", text), [productId]);
      assert.deepEqual(await search("product-variants", text), [variant.id]);
    });
  }

  test("a text that fits nothing finds nothing, and a sign alone does not find everything", async () => {
    for (const text of [`${token}999999`, "%"]) {
      assert.deepEqual(await search("products", text), []);
      assert.deepEqual(await search("product-variants", text), []);
    }
  });

  test("only staff read the barcodes and the source record", async () => {
    const read = async (user?: object) => {
      const options = { depth: 0, overrideAccess: false, ...(user ? { user: user as never } : {}) } as const;

      return {
        product: await database.findByID({ ...options, collection: "products", id: productId }),
        variant: await database.findByID({ ...options, collection: "product-variants", id: variant.id }),
      };
    };
    const staff = await read(fixtureStaffUser("employee"));

    assert.equal(staff.product.source?.group, "خشکبار");
    assert.deepEqual(staff.variant.barcodes, [barcode, `6260${token}002`]);
    for (const user of [undefined, fixtureServiceUser(), { collection: "customers", id: 1 }]) {
      const seen = JSON.stringify(await read(user));

      for (const secret of [barcode, "خشکبار", `كيك يزدي ${token}`]) assert.equal(seen.includes(secret), false);
    }
  });

  test("a visitor cannot find a product by a field that only staff read", async () => {
    await assert.rejects(database.find({ collection: "product-variants", overrideAccess: false, where: { barcodes: { like: barcode } } }));
    await assert.rejects(database.find({ collection: "products", overrideAccess: false, where: { "source.group": { equals: "خشکبار" } } }));
  });

  test("the public answers about a product hold neither its barcodes nor its source record", async () => {
    const { slug } = await database.findByID({ collection: "products", depth: 0, id: productId, overrideAccess: true });
    const req = await createLocalReq({}, database);
    const page = await productPageAt({ errors: fixtureOperationErrors, input: { slug }, operation: undefined as never, req }, new Date());
    const cards = await loadProductCards(req, [productId], new Date());

    // Before the contract cuts anything off, and after it.
    for (const answer of [page, cards, z.encode(cmsOperations.catalog.getProductPage.output, page)]) {
      const text = JSON.stringify(answer);

      for (const secret of ["barcodes", "source", barcode, "خشکبار"]) assert.equal(text.includes(secret), false, secret);
    }
    assert.deepEqual(cards[0]?.soleVariant, { id: variant.id, title: variant.title });
  });
}
