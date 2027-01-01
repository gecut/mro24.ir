import assert from "node:assert/strict";
import test from "node:test";

import configPromise from "../../payload.config";
import { datasets, exchangeCollections } from "./_datasets.constants";

const config = await configPromise;
const fieldsOf = (slug: string) => config.collections.find((entry) => entry.slug === slug)?.flattenedFields ?? [];

test("every column names a field of its collection, and every status has the words of its form", () => {
  for (const collection of exchangeCollections) {
    for (const column of datasets[collection].columns) {
      const [name] = column.path.split(".");
      const field = fieldsOf(collection).find((entry) => entry.name === name);

      assert.ok(field, `${collection}.${column.path}`);
      if (column.kind !== "choice") continue;
      assert.ok(field.type === "select", `${collection}.${column.path}`);
      const words = field.options.map((option) => (
        typeof option === "string" ? [option, option] : [option.value, option.label]
      ));

      assert.deepEqual({ ...column.options }, Object.fromEntries(words), `${collection}.${column.path}`);
    }
  }
});

test("no column holds a secret, and personal data is for an admin only", () => {
  const secret = /password|hash|salt|session|token|otp|apikey|source/iu;
  const personal = /phone|email|address|customer/iu;

  for (const collection of exchangeCollections) {
    const paths = datasets[collection].columns.map(({ path }) => path);

    assert.deepEqual(paths.filter((path) => secret.test(path)), [], collection);
    if (paths.some((path) => personal.test(path))) assert.equal(datasets[collection].access, "admin", collection);
  }
});
