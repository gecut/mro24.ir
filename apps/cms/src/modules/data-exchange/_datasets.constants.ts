import { orderStatusLabels } from "@repo/schema/orders/labels";

import type { Column, Dataset, ExchangeCollection } from "./dataset.types";

import { readOrderItems } from "./_order-items.service";
import { readProductCategories } from "./_product-categories.service";

export const VERSION_HEADING = "نسخه (دست نزنید)";

const productStatuses = { draft: "پیش‌نویس", published: "منتشرشده", retired: "دیگر فروخته نمی‌شود" } as const;
const customerStatuses = { active: "فعال", disabled: "غیرفعال", locked: "قفل‌شده" } as const;

const slug: Column = { heading: "لینک صفحه", kind: "text", path: "slug", use: "fixed" };
const googleTexts: Column[] = [
  { heading: "عنوان در گوگل", kind: "text", maxLength: 70, path: "seoTitle" },
  { heading: "توضیح در گوگل", kind: "text", maxLength: 170, path: "seoDescription" },
];
const money = (heading: string, path: string): Column => ({ heading: `${heading} (تومان)`, kind: "number", minimum: 0, path });
const text = (heading: string, path: string): Column => ({ heading, kind: "text", path });
const time = (heading: string, path: string): Column => ({ heading, kind: "time", path });

/**
 * Everything that leaves the panel as a file or comes back from one. A field that is not listed here never does: not the
 * password fields of a customer, the texts of the warehouse or the formatted description of a product.
 */
export const datasets: Readonly<Record<ExchangeCollection, Dataset>> = {
  brands: {
    access: "staff",
    columns: [{ ...text("نام برند", "title"), required: true }, slug],
    import: { key: "slug" },
  },
  categories: {
    access: "staff",
    columns: [
      { ...text("نام دسته‌بندی", "title"), required: true },
      slug,
      { heading: "دسته‌بندی بالاتر (لینک صفحه)", kind: "link", path: "parent", to: "categories" },
      { heading: "فعال", kind: "switch", path: "active", required: true },
      { heading: "نمایش در صفحه اصلی", kind: "switch", path: "showOnHome", required: true },
      { heading: "ترتیب نمایش", kind: "number", path: "sortOrder", required: true },
      text("توضیحات", "description"),
      ...googleTexts,
    ],
    import: { key: "slug" },
  },
  customers: {
    access: "admin",
    columns: [
      text("شماره موبایل", "phone"),
      text("نام", "firstName"),
      text("نام خانوادگی", "lastName"),
      text("ایمیل", "email"),
      { heading: "وضعیت", kind: "choice", options: customerStatuses, path: "status" },
      time("عضویت", "createdAt"),
    ],
  },
  orders: {
    access: "admin",
    columns: [
      text("شماره سفارش", "number"),
      { heading: "وضعیت", kind: "choice", options: orderStatusLabels, path: "status" },
      time("زمان ثبت", "createdAt"),
      text("نام خریدار", "customerSnapshot.firstName"),
      text("نام خانوادگی خریدار", "customerSnapshot.lastName"),
      text("موبایل خریدار", "customerSnapshot.phone"),
      text("شهر و محله", "shippingAddressSnapshot.city"),
      text("نشانی", "shippingAddressSnapshot.addressLine"),
      text("روش ارسال", "shippingMethodSnapshot.title"),
      text("کالاها", "items"),
      money("جمع کالاها", "subtotal"),
      money("تخفیف", "discountAmount"),
      money("هزینه ارسال", "shippingAmount"),
      money("مالیات", "taxAmount"),
      money("مبلغ نهایی", "finalAmount"),
      text("کد رهگیری", "trackingCode"),
      time("زمان ارسال", "shippedAt"),
      time("زمان تحویل", "deliveredAt"),
      text("یادداشت مشتری", "customerNote"),
    ],
    related: { path: "items", read: readOrderItems },
  },
  "product-variants": {
    access: "staff",
    columns: [
      { ...text("کد انبار", "sku"), required: true, use: "fixed" },
      { heading: "محصول (لینک صفحه)", kind: "link", path: "product", required: true, to: "products", use: "fixed" },
      { ...text("نام محصول", "product.title"), use: "shown" },
      { ...text("نام مدل", "title"), required: true },
      { heading: "بارکدها", kind: "barcodes", path: "barcodes" },
      { ...money("قیمت فروش", "price"), required: true },
      money("قیمت حراج", "salePrice"),
      time("شروع حراج", "saleFrom"),
      time("پایان حراج", "saleUntil"),
      { heading: "موجودی", kind: "number", minimum: 0, path: "stockQuantity", required: true },
      { heading: "فعال", kind: "switch", path: "active", required: true },
    ],
    import: { key: "sku" },
  },
  products: {
    access: "staff",
    columns: [
      { ...text("نام محصول", "title"), required: true },
      slug,
      { heading: "برند (لینک صفحه)", kind: "link", path: "brand", to: "brands" },
      { heading: "دسته‌بندی‌ها (لینک صفحه)", kind: "links", path: "categories", to: "categories" },
      { heading: "وضعیت", kind: "choice", options: productStatuses, path: "status", required: true },
      ...googleTexts,
    ],
    import: {
      check: ({ categories, status }, isNew) => {
        if (status !== "published") return null;
        if (isNew) return "محصول تازه را «پیش‌نویس» وارد کنید. بعد از ساختن مدل آن، منتشرش کنید.";

        return categories === null ? "محصول منتشرشده حداقل یک دسته‌بندی لازم دارد." : null;
      },
      key: "slug",
    },
    related: { path: "categories", read: readProductCategories },
  },
};

export const exchangeCollections = Object.keys(datasets) as ExchangeCollection[];
export const importableCollections = exchangeCollections.filter((collection) => datasets[collection].import !== undefined);
