/**
 * The closed home page. Staff may order the sections, pick a ready-made variant, show or hide a section, change the
 * banner photo and manage the slides of the hero; everything else is code. This module has no imports, so the panel and the storefront can both read it.
 */

/** The look of the hero. It is always the first section and always visible, so it is not in `homeSections`. */
export const heroVariants = ["full", "compact"] as const;

export type HeroVariant = (typeof heroVariants)[number];

export const heroVariantLabels = {
  full: "تمام‌صفحه",
  compact: "کوتاه",
} as const satisfies Record<HeroVariant, string>;

/** Every section in its default order. The first variant of a section is its default. */
export const homeSections = {
  categories: { defaultVisible: true, label: "دسته‌بندی‌ها", variants: ["tiles", "grid"], },
  offers: { defaultVisible: true, label: "پیشنهادهای زمان‌دار", variants: ["carousel"], },
  products: { defaultVisible: true, label: "محصولات تازه", variants: ["grid", "band"], },
  about: { defaultVisible: true, label: "درباره ما", variants: ["story"], },
  bestSellers: { defaultVisible: true, label: "پرفروش‌ترین‌ها", variants: ["carousel", "grid"], },
  brands: { defaultVisible: true, label: "برندها", variants: ["marquee"], },
  banner: { defaultVisible: false, label: "بنر", variants: ["split", "overlay"], },
  articles: { defaultVisible: true, label: "مقاله‌ها", variants: ["carousel", "grid"], },
  faq: { defaultVisible: true, label: "پرسش‌های متداول", variants: ["hub"], },
} as const satisfies Record<string, { defaultVisible: boolean; label: string; variants: readonly [string, ...string[]] }>;

export type HomeSectionKey = keyof typeof homeSections;

export type HomeSectionVariant = (typeof homeSections)[HomeSectionKey]["variants"][number];

export const homeSectionKeys = Object.keys(homeSections) as HomeSectionKey[];

/** The word staff read for each variant. Two sections that share a variant share its word. */
export const homeVariantLabels = {
  story: "متن و تصویر",
  marquee: "ردیف متحرک",
  tiles: "تصویرهای کوچک",
  grid: "کارت‌ها در چند ردیف",
  band: "یک ردیف با زمینه رنگی",
  split: "متن کنار تصویر",
  overlay: "متن در گوشه تصویر",
  carousel: "یک ردیف ورق‌زدنی",
  hub: "پرسش‌ها با دسته‌بندی",
} as const satisfies Record<HomeSectionVariant, string>;

/** The photos the banner accepts. Media are stored inside 1920×1920, so `recommended` is the largest useful size. */
export const homeBannerRule = {
  minimumHeight: 720,
  minimumWidth: 1280,
  ratio: 16 / 9,
  recommendedHeight: 1080,
  recommendedWidth: 1920,
  tolerance: 0.03,
} as const;

/** The photos a slide of the hero accepts: the shape of the slider, 21:10, so nothing of a photo is cut off. */
export const heroSlideRule = {
  minimumHeight: 600,
  minimumWidth: 1260,
  ratio: 21 / 10,
  recommendedHeight: 900,
  recommendedWidth: 1890,
  tolerance: 0.03,
} as const;

/** More slides than this are never seen, and each one costs the first page of the shop a photo. */
export const heroSlideLimit = 8;
