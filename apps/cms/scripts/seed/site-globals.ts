import { defaultHomeSections } from "@repo/schema/content/home-sections-rules";
import { shopIdentity } from "@repo/schema/content/shop-identity";

import type { ContactChannel } from "@/generated/payload-types";

/** The globals that a new shop starts with. The staff change them in the panel afterwards. */
export const seedNavigationItems = [
  { label: "خانه", newTab: false, sortOrder: 0, url: "/", },
  { label: "فروشگاه", newTab: false, sortOrder: 1, url: "/shop", },
  { label: "مجله", newTab: false, sortOrder: 2, url: "/blogs", },
  { label: "درباره ما", newTab: false, sortOrder: 3, url: "/about-us", },
  { label: "تماس با ما", newTab: false, sortOrder: 4, url: "/contact", },
  { label: "همکاری", newTab: false, sortOrder: 5, url: "/cooperation", },
];

/** Every section of the home page, in the default order and form. */
export const seedHomeSections = defaultHomeSections.map((section) => ({ ...section, }));

export const seedContactChannels: NonNullable<ContactChannel["channels"]> = [
  { handle: "+982100000000", kind: "phone", placements: ["footer", "contact-page",], },
  { handle: "support@example.com", kind: "email", placements: ["footer", "contact-page",], },
];

// The days agree with the default of the return policy (`commercePolicyDefaults.returns.windowDays`).
// Only what the shop itself does. A promise about couriers, packing or originality is for the staff to add.
const purchaseNotes = [
  "روش و هزینه ارسال پیش از پرداخت نشان داده می‌شود",
  "قیمت و موجودی نهایی در سبد خرید محاسبه می‌شود",
  "۷ روز مهلت بازگرداندن کالا طبق رویه بازگرداندن",
  "پرداخت آنلاین با کارت‌های شتاب",
].join("\n");

const careGuide = [
  "تاریخ مصرف و شرایط نگهداری نوشته‌شده روی بسته‌بندی را بخوانید.",
  "کالای یخچالی و منجمد را پس از تحویل زود در یخچال یا فریزر بگذارید.",
  "مواد شوینده را دور از مواد غذایی و دسترس کودکان نگه دارید.",
].join("\n");

export const seedStoreSettings = {
  defaultSeoDescription: shopIdentity.description,
  defaultSeoTitle: `${shopIdentity.name} | ${shopIdentity.tagline}`,
  orderNumberPrefix: shopIdentity.orderNumberPrefix,
  paymentTimeoutMinutes: 20,
  productPage: { careGuide, purchaseNotes, },
  storeName: shopIdentity.name,
};
