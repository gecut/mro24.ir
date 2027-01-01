/**
 * Who the shop is: the one place that a new shop changes for its name, its words and its two colours.
 *
 * The storefront, the panel, the structured data, the app icons (`pnpm brand:build`) and the first settings of the
 * CMS read it. The colours stand once more in the two stylesheets, because CSS cannot import this file;
 * `pnpm brand:check` holds them together. The whole way to a new shop: docs/operations/NEW-SHOP.md.
 */
export const shopIdentity = {
  name: "مستر اُ",
  /** The two Latin lines beside the logo at the top of the phone. */
  latin: { kind: "HYPERMARKET", name: "Mr.O" },
  /** What the shop is, after its name in the title of the home page. */
  tagline: "فروشگاه اینترنتی هایپرمارکتی",
  /** One sentence for search engines, link previews and the footer. */
  description: "خرید آنلاین مواد غذایی، لبنیات، نوشیدنی، تنقلات، محصولات بهداشتی و مایحتاج روزانه از مستر اُ.",
  /** The first letters of every order number; staff can change them later in the panel. */
  orderNumberPrefix: "MRO",
  colors: {
    /** Buttons, links, the logo, the ground of the app icon and the browser bar: `--brand` and `--accent`. */
    brand: "#0c7e52",
    /** Sales, waiting work and the mark on the tile of the panel: `--event`. White cannot be read on it. */
    event: "#efb13b",
  },
} as const;
