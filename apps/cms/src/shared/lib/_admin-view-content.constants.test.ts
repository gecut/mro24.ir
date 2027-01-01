import assert from "node:assert/strict";
import test from "node:test";

import { formOutline, pagesOf } from "../../../test/admin-form";
import configPromise from "../../payload.config";

const { adminOf, collection, fieldOf } = pagesOf(await configPromise);

// Appendix A of the design.
const outlines = {
  "article-categories": [{ sidebar: ["active"] }, "title", "description", "slug"],
  articles: [
    { sidebar: ["featured", "category", "author", "publishedAt", "publishedBy"] },
    { متن: ["title", "excerpt", "featuredImage", "content", "hashtags"] },
    { "لینک و گوگل": ["slug", "seoTitle", "seoDescription"] },
  ],
  faqs: [{ sidebar: ["published", "sortOrder"] }, "question", "answer"],
};

for (const [slug, expected] of Object.entries(outlines)) {
  test(`the page of ${slug} has the order of the design`, () => {
    // Payload adds the state of a publication by itself, after the entries.
    const fields = collection(slug).fields.filter((field) => !("name" in field && field.name === "_status"));

    assert.deepEqual(formOutline(fields), expected);
  });
}

// Appendix B, with the search fields and the sorts of before.
const lists = {
  "article-categories": { columns: ["title", "active", "updatedAt"], search: ["title", "slug"], sort: "title" },
  articles: {
    columns: ["title", "_status", "featured", "category", "publishedAt"],
    search: ["title", "slug", "excerpt"],
    sort: "-publishedAt",
  },
  faqs: { columns: ["question", "published", "sortOrder"], search: ["question"], sort: "sortOrder" },
};

for (const [slug, { columns, search, sort }] of Object.entries(lists)) {
  test(`the list of ${slug} has the columns, the search and the sort of the design`, () => {
    const { admin, defaultSort } = collection(slug);

    assert.deepEqual(admin?.defaultColumns, columns);
    assert.deepEqual(admin.listSearchableFields, search);
    assert.equal(defaultSort, sort);
    assert.deepEqual(admin.pagination, { defaultLimit: 25, limits: [25, 50, 100] });
  });
}

test("nobody types when and by whom an article was published, not even for many at once", () => {
  for (const name of ["publishedAt", "publishedBy"]) {
    const admin = adminOf("articles", name);

    assert.equal(admin?.readOnly, true, name);
    assert.equal(admin.disableBulkEdit, true, name);
  }
  assert.equal(fieldOf("articles", "publishedAt").index, true);
});

test("an article still saves itself and keeps the setting for a later publication", () => {
  const { versions } = collection("articles");

  assert.ok(typeof versions === "object" && typeof versions.drafts === "object");
  assert.ok(versions.drafts.autosave);
  // Its menu is hidden by the theme. Without the setting a database enum would change.
  assert.equal(versions.drafts.schedulePublish, true);
});
