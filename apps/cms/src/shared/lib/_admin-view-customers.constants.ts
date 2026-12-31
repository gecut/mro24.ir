import type { AdminView } from "./admin-view.util";

import { listSearchFields } from "./list-search.util";

export const customerViews: Record<string, AdminView> = {
  addresses: {
    form: [
      "customer",
      "label",
      "city",
      "addressLine",
      "isDefault",
      // The site asks for none of these, so nobody would know what to write.
      { offForm: ["province", "postalCode", "plaque", "unit", "lat", "lng"] },
    ],
    list: { columns: ["label", "city", "addressLine", "isDefault"] },
  },
  "cart-items": {
    form: ["cart", "variant", "quantity"],
    list: { columns: ["variant", "quantity"] },
  },
  carts: {
    form: [
      "customer",
      "status",
      { columns: ["variant", "quantity"], join: "items" },
      { offForm: ["anonymousSessionId"] },
    ],
    list: { columns: ["id", "updatedAt", "status"] },
  },
  customers: {
    form: [
      { sidebar: ["status", "phoneVerifiedAt"] },
      {
        tabs: [
          {
            fields: [
              ["firstName", "lastName"],
              ["phone", "email"],
              {
                canAdd: true,
                columns: ["label", "city", "addressLine", "isDefault"],
                join: "addresses",
              },
            ],
            label: "مشخصات",
          },
          {
            fields: [{ columns: ["number", "status", "finalAmount", "createdAt"], join: "orders" }],
            label: "سفارش‌ها",
          },
          {
            fields: [
              { columns: ["body", "rating", "status", "createdAt"], join: "reviews" },
              { columns: ["product", "createdAt"], join: "wishlist" },
              // The first column has no cell of its own, because Payload hangs the button that opens a row on it.
              { columns: ["id", "updatedAt", "status"], join: "carts" },
            ],
            label: "فعالیت",
          },
        ],
      },
      { offForm: ["fullName"] },
    ],
    list: {
      columns: ["fullName", "status", "phone", "createdAt"],
      search: listSearchFields.customers,
    },
  },
  inquiries: {
    form: [
      { fields: ["message"], section: "پیام" },
      // The date ends the section above it. Payload looks for it only at the top of the form, and would add a second
      // one with a second index.
      "createdAt",
      {
        description: "خودتان تماس بگیرید؛ از پنل پیامی فرستاده نمی‌شود.",
        fields: ["fullName", "phone"],
        section: "فرستنده",
      },
      {
        fields: [
          "status",
          { component: "@/admin/inquiries/menu-refresh.comp.client#InquiryMenuRefresh", ui: "menuRefresh" },
        ],
        section: "رسیدگی",
      },
    ],
    list: {
      columns: ["fullName", "status", "phone", "message", "createdAt"],
      search: listSearchFields.inquiries,
      tabs: ["new", "in-review", "resolved"],
    },
  },
  reviews: {
    form: [
      {
        fields: [
          "rating",
          "body",
          { component: "@/admin/reviews/moderation-actions.comp.client#ModerationActions", ui: "moderationActions" },
          "status",
          "moderatedBy",
          "moderatedAt",
        ],
        section: "نظر",
      },
      { fields: ["showOnHome"], section: "صفحه اصلی" },
      {
        fields: [["authorName", "city"], ["customer", "order"], "source"],
        section: "نویسنده",
      },
      // Outside the section for the same reason as in `inquiries`.
      "createdAt",
    ],
    list: {
      columns: ["authorName", "status", "rating", "body", "showOnHome", "source", "createdAt"],
      search: ["body", "authorName"],
      tabs: ["pending", "approved", "rejected"],
    },
  },
  "stock-alerts": {
    form: ["customer", "variant", "status", "requestedAt", "notifiedAt", "nextAttemptAt"],
    list: { columns: ["variant", "status", "customer", "requestedAt"] },
  },
  "wishlist-items": {
    form: ["customer", "product"],
    list: { columns: ["product", "createdAt"] },
  },
};
