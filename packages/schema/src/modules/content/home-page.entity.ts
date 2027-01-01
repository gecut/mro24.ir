import { defineEntity, field } from "@nexload-sdk/payload-schema";
import { toPersianDigits } from "@nexload-sdk/persian/digits";

import { heroSlideLimit, heroSlideRule } from "./hero-slide.constants";
import { limitedText } from "./page-kit.util";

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

/** What staff change on the home page: its banners and the sentence of the coloured band. The order of the sections is code. */
export const homePageEntity = defineEntity({
  name: "HomePage",
  fields: {
    slides: field.array({
      fields: heroSlideFields,
      maxRows: heroSlideLimit,
      payload: {
        admin: { description: "بنرهای بالای صفحه اصلی، به همین ترتیب. تا وقتی بنری ندارید، این بخش دیده نمی‌شود.", },
        label: "بنرها",
        labels: { plural: "بنرها", singular: "بنر", },
      },
    }),
    bandText: limitedText(80, {
      description: "یک جمله کوتاه روی نوار نارنجی وسط صفحه؛ مثلاً درباره ارسال. اگر خالی باشد، نوار دیده نمی‌شود.",
      label: "جمله نوار رنگی",
    }),
  },
});
