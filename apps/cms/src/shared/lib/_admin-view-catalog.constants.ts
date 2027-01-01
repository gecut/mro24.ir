import type { AdminView } from "./admin-view.util";

import { listSearchFields } from "./list-search.util";

export const catalogViews: Record<string, AdminView> = {
  brands: {
    form: ["title", "logo", "slug"],
    list: { columns: ["title", "logo", "updatedAt"], search: ["title", "slug"] },
  },
  categories: {
    form: [
      { sidebar: ["active", "showOnHome", "sortOrder"] },
      { fields: ["title", "parent", "image", "description"], section: "مشخصات" },
      { fields: ["slug", "seoTitle", "seoDescription"], section: "لینک و گوگل" },
      { canAdd: true, columns: ["title", "active"], join: "children" },
      { canAdd: true, columns: ["product", "sortOrder"], join: "products" },
    ],
    list: { columns: ["title", "active", "parent", "showOnHome"], search: ["title", "slug"] },
  },
  "discount-categories": {
    form: ["discount", "category"],
    list: { columns: ["category"] },
  },
  "discount-products": {
    form: ["discount", "product"],
    list: { columns: ["product"] },
  },
  "discount-redemptions": {
    form: ["discount", "customer", "order", "amount"],
    list: { columns: ["order", "customer", "amount", "createdAt"] },
  },
  discounts: {
    form: [
      { sidebar: ["active"] },
      {
        fields: [
          "code",
          "kind",
          { row: ["fixedAmount"], when: ({ kind }) => kind === "fixed" },
          { row: ["basisPoints", "maxDiscount"], when: ({ kind }) => kind === "percentage" },
          "minSubtotal",
        ],
        section: "کد و مقدار",
      },
      { fields: [["startsAt", "endsAt"], ["usageLimit", "perCustomerLimit"]], section: "زمان و سقف مصرف" },
      {
        fields: [
          "scope",
          {
            row: [{ canAdd: true, columns: ["product"], join: "targetProducts" }],
            when: ({ scope }) => scope === "products",
          },
          {
            row: [{ canAdd: true, columns: ["category"], join: "targetCategories" }],
            when: ({ scope }) => scope === "categories",
          },
        ],
        section: "کالاهای مشمول تخفیف",
      },
    ],
    list: { columns: ["code", "active", "kind", "scope", "endsAt"], search: ["code"] },
  },
  media: {
    form: ["alt", { removed: ["caption"] }],
    list: { columns: ["filename", "alt", "createdAt"], search: ["filename", "alt"] },
  },
  "product-categories": {
    form: ["product", "category", "sortOrder"],
    list: { columns: ["category", "product", "sortOrder"] },
  },
  "product-media": {
    form: ["product", "media", "sortOrder", "isPrimary"],
    list: { columns: ["media", "isPrimary", "sortOrder"] },
  },
  imports: {
    form: [
      "collectionSlug",
      "preview",
      { offForm: ["importedBy", "updatedCount", "createdCount"] },
    ],
    list: { columns: ["filename", "collectionSlug", "importedBy", "updatedCount", "createdCount", "createdAt"] },
  },
  "product-variants": {
    form: [
      { sidebar: ["active"] },
      { fields: ["product", ["title", "sku"], "barcodes"], section: "مشخصات" },
      { fields: ["price", "stockQuantity", "waitingAlerts"], section: "قیمت و موجودی" },
      { fields: ["salePrice", ["saleFrom", "saleUntil"]], section: "حراج" },
      // The site shows one price; a price for a quantity would surprise the customer in the cart.
      { removed: ["pricingTiers"] },
    ],
    list: {
      columns: ["sku", "active", "product", "price", "stockQuantity", "waitingAlerts", "title"],
      search: listSearchFields["product-variants"],
    },
  },
  products: {
    form: [
      { sidebar: ["status"] },
      {
        tabs: [
          {
            fields: [
              "title",
              "brand",
              "description",
              { canAdd: true, columns: ["category"], join: "categories" },
            ],
            label: "نام و توضیحات",
          },
          {
            fields: [{ canAdd: true, columns: ["title", "price", "stockQuantity", "active", "sku"], join: "variants" }],
            label: "مدل‌ها، قیمت و موجودی",
          },
          {
            fields: [{ canAdd: true, columns: ["media", "isPrimary", "sortOrder"], join: "media" }],
            label: "تصویرها",
          },
          { fields: ["slug", "seoTitle", "seoDescription"], label: "لینک و گوگل" },
          { fields: ["source"], label: "انبار" },
        ],
      },
    ],
    list: { columns: ["title", "status", "updatedAt"], search: listSearchFields.products },
  },
};
