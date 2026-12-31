import { defineEntity, field } from "@nexload-sdk/payload-schema";
import { toPersianDigits } from "@nexload-sdk/persian/digits";

import {
  heroSlideLimit,
  heroSlideRule,
  heroVariantLabels,
  heroVariants,
  homeBannerRule,
  homeSectionKeys,
  homeSections,
  type HomeSectionVariant,
  homeVariantLabels
} from "./home-sections.constants";
import { defaultHomeSections } from "./home-sections.service";

const sectionLabels = Object.fromEntries(
  homeSectionKeys.map((key) => [key, homeSections[key].label] as const)
) as Record<(typeof homeSectionKeys)[number], string>;

// A select knows one list for every row. Which variant fits which section is the rule in `homeSectionsProblem`.
const sectionVariants = Object.keys(homeVariantLabels) as HomeSectionVariant[];

const bannerHelp = toPersianDigits(
  `یک تصویر افقی با اندازه ${homeBannerRule.recommendedWidth} در ${homeBannerRule.recommendedHeight} انتخاب کنید. `
  + `تصویر کوچک‌تر با همین شکل هم پذیرفته می‌شود، تا ${homeBannerRule.minimumWidth} در ${homeBannerRule.minimumHeight}. `
  + "اگر خالی بماند، تصویر آماده سایت دیده می‌شود."
);

const slideHelp = toPersianDigits(
  `اندازه مناسب ${heroSlideRule.recommendedWidth} در ${heroSlideRule.recommendedHeight} است. `
  + `تصویر کوچک‌تر با همین شکل هم پذیرفته می‌شود، تا ${heroSlideRule.minimumWidth} در ${heroSlideRule.minimumHeight}.`
);

/** A page of the shop or a whole https address. `//host` would leave the shop without anyone noticing. */
const SLIDE_LINK = /^(?:\/(?!\/)|https:\/\/)\S*$/u;

export const heroSlideFields = {
  image: field.upload({
    payload: { admin: { description: slideHelp, }, label: "تصویر", maxDepth: 1, },
    relationTo: "media",
    required: true,
  }),
  alt: field.text({
    maxLength: 200,
    minLength: 1,
    payload: {
      admin: { description: "آنچه روی تصویر نوشته یا دیده می‌شود. کسی که تصویر را نمی‌بیند، این را می‌شنود.", },
      label: "متن تصویر",
    },
    required: true,
    trim: true,
  }),
  link: field.text({
    nullable: true,
    payload: {
      admin: {
        className: "ltr-field",
        description: "با زدن روی تصویر، این صفحه باز می‌شود. مثلاً \u200E/shop، یا یک لینک کامل که با \u200Ehttps://\u200E شروع می‌شود. "
          + "اگر خالی باشد، تصویر جایی را باز نمی‌کند.",
        rtl: false,
      },
      label: "لینک",
    },
    schema: (schema) => schema.refine((value) => SLIDE_LINK.test(value), "لینک باید با / یا https:// شروع شود."),
    trim: true,
  }),
} as const;

export const homePageEntity = defineEntity({
  name: "HomePage",
  fields: {
    heroVariant: field.select({
      defaultValue: "full",
      labels: heroVariantLabels,
      payload: { label: "شکل بخش اول", },
      required: true,
      values: heroVariants,
    }),
    slides: field.array({
      fields: heroSlideFields,
      maxRows: heroSlideLimit,
      payload: {
        admin: {
          description: "تصویرهای بزرگ بالای صفحه اصلی، به همین ترتیب. تا وقتی اسلایدی ندارید، «بخش اول» با متن سایت دیده می‌شود.",
        },
        label: "اسلایدها",
        labels: { plural: "اسلایدها", singular: "اسلاید", },
      },
    }),
    sections: field.array({
      defaultValue: defaultHomeSections.map((section) => ({ ...section, })),
      fields: {
        key: field.select({
          labels: sectionLabels,
          payload: { label: "بخش", },
          required: true,
          values: homeSectionKeys,
        }),
        variant: field.select({
          labels: homeVariantLabels,
          payload: { label: "شکل", },
          required: true,
          values: sectionVariants,
        }),
        visible: field.boolean({
          defaultValue: true,
          payload: { label: "در صفحه اصلی دیده شود", },
          required: true,
        }),
      },
      payload: {
        admin: {
          description: "ترتیب بخش‌ها در سایت همین است. جای هر بخش را با «بالاتر» و «پایین‌تر» عوض کنید و بخشی را که لازم "
            + "ندارید پنهان کنید. بخشی که هنوز مطلب کافی ندارد، در سایت دیده نمی‌شود.",
        },
        label: "بخش‌های صفحه اصلی",
        labels: { plural: "بخش‌ها", singular: "بخش", },
      },
    }),
    bannerImage: field.upload({
      nullable: true,
      payload: {
        admin: { description: bannerHelp, },
        label: "تصویر بنر",
        maxDepth: 1,
      },
      relationTo: "media",
    }),
  },
});
