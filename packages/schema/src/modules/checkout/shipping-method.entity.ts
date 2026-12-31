import { defineEntity, field } from "@nexload-sdk/payload-schema";
import { IRAN_PROVINCES, PROVINCE_CODES, type ProvinceCode } from "@nexload-sdk/persian/geo";

import { addressBounds } from "../customers/index";
import { canonicalMoney, cityListField, ltrTextField } from "../fields/index";

// The carriers and payment modes a method declares; the order snapshot, the contracts and the lifecycle use the same tuples.
export const shippingProviders = ["post", "tipax", "courier", "freight", "pickup", "other"] as const;

// The shop offers only in-city courier and shop pickup; the full tuple above stays for older order snapshots and the
// lifecycle rules. Staff can create only these two, and the seed holds only these two.
export const offeredShippingProviders = ["courier", "pickup"] as const;

export const shippingPaymentModes = ["prepaid", "pay-on-delivery"] as const;

export const shippingProviderLabels = {
  post: "پست",
  tipax: "تیپاکس",
  courier: "پیک",
  freight: "باربری",
  pickup: "تحویل حضوری",
  other: "سایر",
} as const satisfies Record<(typeof shippingProviders)[number], string>;

export const shippingPaymentModeLabels = {
  prepaid: "همراه سفارش",
  "pay-on-delivery": "هنگام تحویل",
} as const satisfies Record<(typeof shippingPaymentModes)[number], string>;

const provinceLabels = Object.fromEntries(IRAN_PROVINCES.map((province) => [province.code, province.nameFa])) as Record<ProvinceCode, string>;

// https:// at the start and the literal {code} exactly once.
const trackingUrlTemplatePattern = /^https:\/\/(?!(?:.*\{code\}){2})\S*\{code\}\S*$/u;

export function trackingUrlTemplateField (options: { description?: string } = {}) {
  return ltrTextField({
    description: options.description,
    label: "لینک پیگیری مرسوله",
    maxLength: 500,
    nullable: true,
    pattern: trackingUrlTemplatePattern,
    patternMessage: "لینک باید با \u200Ehttps://\u200E شروع شود و یک بار {code} داشته باشد.",
  });
}

const maximumBelowMinimumMessage = "«حداکثر مبلغ سفارش» باید از «حداقل مبلغ سفارش» بیشتر باشد.";

// A bound pair where the maximum does not exceed the minimum matches no order, so the method would hide silently.
function maximumAboveMinimum (value: unknown, { siblingData, }: { siblingData: Partial<Record<string, unknown>> }): string | true {
  const minimum = siblingData.minimumOrderAmount;

  if (typeof value !== "number" || typeof minimum !== "number") return true;

  return value > minimum ? true : maximumBelowMinimumMessage;
}

export const shippingMethodEntity = defineEntity({
  name: "ShippingMethod",
  fields: {
    code: field.text({
      lowercase: true,
      payload: { index: true, label: "کد داخلی", unique: true, admin: { description: "یک نام کوتاه انگلیسی و غیرتکراری؛ مثلاً post.", }, },
      required: true,
      trim: true,
    }),
    title: field.text({
      payload: { label: "نام روش ارسال", admin: { description: "مشتری همین نام را می‌بیند.", }, },
      required: true,
      trim: true,
    }),
    provider: field.select({
      defaultValue: "courier",
      labels: { courier: shippingProviderLabels.courier, pickup: shippingProviderLabels.pickup },
      payload: { label: "شرکت ارسال", },
      required: true,
      values: offeredShippingProviders,
    }),
    description: field.textarea({
      maxLength: 300,
      nullable: true,
      payload: { label: "توضیحات", },
      trim: true,
    }),
    paymentMode: field.select({
      defaultValue: "prepaid",
      labels: shippingPaymentModeLabels,
      payload: {
        label: "زمان پرداخت هزینه ارسال",
        admin: { description: "ارسال رایگان فقط با «همراه سفارش» کار می‌کند.", },
      },
      required: true,
      values: shippingPaymentModes,
    }),
    trackingUrlTemplate: trackingUrlTemplateField({
      description: "لینک سایت شرکت ارسال را وارد کنید و به جای کد رهگیری، {code} بگذارید.",
    }),
    provinces: field.select({
      defaultValue: [],
      hasMany: true,
      labels: provinceLabels,
      payload: {
        label: "استان‌های زیر پوشش",
        admin: { condition: () => false, description: "خالی یعنی همه استان‌ها.", },
      },
      values: PROVINCE_CODES,
    }),
    // Legacy, kept for the policy fallback and older data: the courier is priced by its map zones below, not by a city
    // list, and pickup needs no area, so neither province nor city is shown any more.
    cities: cityListField({
      admin: {
        condition: () => false,
        description: "بعد از نام هر شهر Enter بزنید. خالی یعنی همه شهرها. مشتری شهرش را از همین فهرست انتخاب می‌کند.",
      },
      label: "شهرهای زیر پوشش",
      maxLength: addressBounds.city.maxLength,
    }),
    courierZones: field.group({
      nullable: true,
      payload: {
        label: "محدوده‌های پیک",
        admin: {
          condition: (_data, siblingData) => siblingData.provider === "courier",
          description: "محل فروشگاه را روی نقشه بگذارید و برای هر حلقه، شعاع و هزینه‌ی ارسال را بنویسید. مشتری هزینه‌ی حلقه‌ای را می‌پردازد که نقطه‌ی نشانی‌اش داخل آن است.",
        },
      },
      fields: {
        originLat: field.number({
          ...addressBounds.lat,
          nullable: true,
          payload: { label: "عرض جغرافیایی فروشگاه", },
        }),
        originLng: field.number({
          ...addressBounds.lng,
          nullable: true,
          payload: { label: "طول جغرافیایی فروشگاه", },
        }),
        rings: field.array({
          maxRows: 12,
          nullable: true,
          payload: {
            label: "حلقه‌ها",
            labels: { plural: "حلقه‌ها", singular: "حلقه", },
            admin: { description: "از کوچک‌ترین شعاع شروع کنید. نقطه در کوچک‌ترین حلقه‌ای که آن را می‌پوشاند قیمت می‌خورد.", },
          },
          fields: {
            radiusKm: field.number({
              maximum: 200,
              minimum: 0.1,
              payload: { label: "شعاع (کیلومتر)", admin: { description: "فاصله از فروشگاه تا لبه‌ی این حلقه.", }, },
              required: true,
            }),
            feeAmount: canonicalMoney("feeAmount", {
              overrides: { admin: { description: "هزینه‌ی ارسال برای نشانی‌های داخل این حلقه.", }, label: "هزینه ارسال این حلقه", },
            }),
          },
        }),
      },
    }),
    price: canonicalMoney(
      "price", { overrides: { label: "هزینه ارسال", admin: { description: "مبلغی که مشتری برای ارسال می‌پردازد.", }, }, }
    ),
    freeAbove: canonicalMoney(
      "freeAbove", {
        nullable: true,
        overrides: {
          admin: {
            description: "خرید از این مبلغ به بالا، ارسال رایگان دارد. خالی یعنی مبلغ کلی فروشگاه حساب می‌شود.",
          },
          label: "رایگان برای خرید از",
        },
      }
    ),
    minimumOrderAmount: canonicalMoney(
      "minimumOrderAmount", {
        nullable: true,
        overrides: {
          admin: { description: "برای سفارش‌های کمتر از این مبلغ، این روش نمایش داده نمی‌شود.", },
          label: "حداقل مبلغ سفارش",
        },
      }
    ),
    maximumOrderAmount: canonicalMoney(
      "maximumOrderAmount", {
        nullable: true,
        overrides: {
          admin: {
            description:
              "باید از حداقل مبلغ بیشتر باشد. برای سفارش‌های بیشتر از این مبلغ، این روش نمایش داده نمی‌شود.",
          },
          label: "حداکثر مبلغ سفارش",
          validate: maximumAboveMinimum,
        },
      }
    ),
    minimumItemCount: field.number({
      integer: true,
      minimum: 1,
      nullable: true,
      payload: {
        label: "حداقل تعداد کالا",
        admin: { description: "اگر تعداد کالاهای سفارش کمتر باشد، این روش نمایش داده نمی‌شود.", },
      },
    }),
    active: field.boolean({
      defaultValue: true,
      payload: { index: true, label: "فعال", admin: { description: "اگر خاموش باشد، مشتری این روش را نمی‌بیند.", }, },
    }),
    deliveryEstimate: field.text({
      payload: {
        label: "زمان تقریبی تحویل",
        admin: { description: "همان‌طور که مشتری می‌بیند بنویسید؛ مثلاً «۲ تا ۴ روز کاری».", },
      },
      required: true,
      trim: true,
    }),
    sortOrder: field.number({
      defaultValue: 0,
      integer: true,
      payload: { index: true, label: "ترتیب نمایش", admin: { description: "عدد کوچک‌تر، زودتر دیده می‌شود.", }, },
    }),
  },
});
