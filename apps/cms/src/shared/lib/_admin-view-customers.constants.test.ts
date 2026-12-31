import assert from "node:assert/strict";
import test from "node:test";

import { formOutline, pagesOf } from "../../../test/admin-form";
import configPromise from "../../payload.config";

const { adminOf, collection, fieldsOf } = pagesOf(await configPromise);

const section = (slug: string, label: string) => {
  const found = collection(slug).fields.find((field) => field.type === "group" && field.label === label);

  assert.ok(found?.type === "group", label);

  return found;
};

// Appendix A of the design. The four that open only from a parent keep the order of their entity. `createdAt` stands
// after its section and not in it, because Payload adds a second one when it finds none at the top of the form.
const outlines = {
  addresses: [
    "customer",
    "label",
    "city",
    "addressLine",
    "isDefault",
  ],
  "cart-items": ["cart", "variant", "quantity"],
  carts: ["customer", "status", "items"],
  customers: [
    { sidebar: ["status", "phoneVerifiedAt"] },
    { مشخصات: [["firstName", "lastName"], ["phone", "email"], "addresses"] },
    { "سفارش‌ها": ["orders"] },
    { فعالیت: ["reviews", "wishlist", "carts"] },
  ],
  inquiries: [
    { پیام: ["message"] },
    "createdAt",
    { فرستنده: ["fullName", "phone"] },
    { رسیدگی: ["status", "menuRefresh"] },
  ],
  reviews: [
    { نظر: ["rating", "body", "moderationActions", "status", "moderatedBy", "moderatedAt"] },
    { "صفحه اصلی": ["showOnHome"] },
    { نویسنده: [["authorName", "city"], ["customer", "order"], "source"] },
    "createdAt",
  ],
  "stock-alerts": ["customer", "variant", "status", "requestedAt", "notifiedAt", "nextAttemptAt"],
  "wishlist-items": ["customer", "product"],
};

for (const [slug, expected] of Object.entries(outlines)) {
  test(`the page of ${slug} has the order of the design`, () => {
    assert.deepEqual(formOutline(collection(slug).fields), expected);
  });
}

test("the three jobs of a customer page are tabs", () => {
  const [tabs, ...others] = collection("customers").fields.filter(({ type }) => type === "tabs");

  assert.ok(tabs?.type === "tabs");
  assert.deepEqual(tabs.tabs.map(({ label }) => label), ["مشخصات", "سفارش‌ها", "فعالیت"]);
  assert.deepEqual(others, []);
});

test("the list of reviews has the columns, the search and the order of the design", () => {
  const { admin, defaultSort } = collection("reviews");

  assert.deepEqual(admin?.defaultColumns, ["authorName", "status", "rating", "body", "showOnHome", "source", "createdAt"]);
  assert.deepEqual(admin.listSearchableFields, ["body", "authorName"]);
  assert.deepEqual(admin.pagination, { defaultLimit: 25, limits: [25, 50, 100] });
  assert.equal(defaultSort, "-createdAt");
});

test("the tables of a customer and of a cart have their columns, and only an address can be added", () => {
  const joinsOf = (slug: string) => Object.fromEntries([...fieldsOf(slug)].flatMap(([name, field]) => (
    field.type === "join" ? [[name, { canAdd: field.admin?.allowCreate, columns: field.admin?.defaultColumns }]] : []
  )));

  assert.deepEqual(joinsOf("customers"), {
    addresses: { canAdd: true, columns: ["label", "city", "addressLine", "isDefault"] },
    // Payload hangs the button that opens a row on the first column only when it has no cell of its own.
    carts: { canAdd: false, columns: ["id", "updatedAt", "status"] },
    orders: { canAdd: false, columns: ["number", "status", "finalAmount", "createdAt"] },
    reviews: { canAdd: false, columns: ["body", "rating", "status", "createdAt"] },
    wishlist: { canAdd: false, columns: ["product", "createdAt"] },
  });
  assert.deepEqual(joinsOf("carts"), { items: { canAdd: false, columns: ["variant", "quantity"] } });
});

test("what the system or the two buttons write is read-only on the page", () => {
  for (const path of [
    "customers.phoneVerifiedAt",
    "inquiries.createdAt",
    "reviews.createdAt",
    "reviews.moderatedAt",
    "reviews.moderatedBy",
    "reviews.status",
  ]) {
    const [slug = "", name = ""] = path.split(".");

    assert.equal(adminOf(slug, name)?.readOnly, true, path);
  }
});

test("a decision on many reviews at once is not offered, because it would record nobody", () => {
  for (const name of ["moderatedAt", "moderatedBy", "status"]) {
    assert.equal(adminOf("reviews", name)?.disableBulkEdit, true, name);
  }
});

test("the buttons of a review are a component without data", () => {
  const field = fieldsOf("reviews").get("moderationActions");

  assert.equal(field?.type, "ui");
  assert.deepEqual(field.admin, {
    components: { Field: "@/admin/reviews/moderation-actions.comp.client#ModerationActions" },
    disableBulkEdit: true,
    disableListColumn: true,
  });
});

test("a message says that the panel sends no answer", () => {
  assert.equal(
    section("inquiries", "فرستنده").admin?.description,
    "خودتان تماس بگیرید؛ از پنل پیامی فرستاده نمی‌شود.",
  );
});
