import assert from "node:assert/strict";
import test from "node:test";

import { defaultHomePage } from "@repo/contracts/cms";
import { AppRouterContext } from "next/dist/shared/lib/app-router-context.shared-runtime";
import { renderToStaticMarkup } from "react-dom/server";

import { CartProvider } from "@/modules/carts/features";
import { OverlayProvider } from "@/shared/ui";

import type { HomeSection } from "./_composition.util";
import type { LandingData } from "./_data.types";

import { LandingView } from "./_view.comp";

const router = {
  back: () => {},
  bfcacheId: "0",
  forward: () => {},
  prefetch: () => {},
  push: () => {},
  refresh: () => {},
  replace: () => {},
};
const logo = { alt: "نشان", height: 100, id: 1, url: "/media/logo.webp", width: 200 };
const category = {
  description: null,
  image: null,
  parentId: null,
  seoDescription: null,
  seoTitle: null,
  showOnHome: true,
};
const prices = {
  basePrice: null,
  discountPercent: null,
  maximumPrice: 480_000,
  minimumPrice: 480_000,
  minimumTierPrice: null,
  quantityPrices: [],
};

const landing: LandingData = {
  bestSellers: [],
  brands: [1, 2, 3].map((id) => ({ id, logo, slug: `brand-${id}`, title: `برند ${id}` })),
  categories: [{ ...category, id: 1, slug: "caps", title: "کپ" }],
  faqs: [{ answer: { root: { children: [] } }, category: "general", id: 1, question: "چطور سفارش بدهم؟" }],
  featuredProducts: [
    {
      brand: null,
      createdAt: "2026-01-01T00:00:00.000Z",
      hasTierPricing: false,
      hoverImage: null,
      id: 1,
      image: null,
      inStock: true,
      priceChange: null,
      prices,
      rating: null,
      slug: "cap",
      soleVariant: null,
      title: "کپ کتان",
    },
  ],
  home: defaultHomePage,
  latestArticles: [
    {
      category: { description: null, id: 1, slug: "guide", title: "راهنما" },
      excerpt: "چند نکته",
      featuredImage: null,
      id: 1,
      publishedAt: null,
      slug: "guide",
      title: "نگهداری کلاه",
    },
  ],
  offers: [],
};

function render(changes: Partial<LandingData> = {}, sections: HomeSection[] = landing.home.sections) {
  return renderToStaticMarkup(
    <AppRouterContext.Provider value={router}><CartProvider><OverlayProvider>
      <LandingView
        contactChannels={[]}
        landing={{ ...landing, ...changes, home: { ...landing.home, sections } }}
      />
    </OverlayProvider></CartProvider></AppRouterContext.Provider>,
  );
}

const sectionIds = (html: string) =>
  [...html.matchAll(/<section\b[^>]*?\bid="([^"]+)"/g)].map(([, id]) => id);

const [card] = landing.featuredProducts;
const goods: Partial<LandingData> = card ? { bestSellers: [card], offers: [{ ...card, saleEndsAt: "2999-01-01T00:00:00.000Z" }] } : {};

test("the default page draws every default section in order, each under its own key", () => {
  assert.deepEqual(sectionIds(render(goods)), [
    "categories",
    "offers",
    "products",
    "about",
    "bestSellers",
    "brands",
    "articles",
    "faq",
  ]);
});

test("without an offer or a sale those two sections are not on the page", () => {
  const ids = sectionIds(render());

  assert.equal(ids.includes("offers"), false);
  assert.equal(ids.includes("bestSellers"), false);
});

test("the slides of staff stand in place of the text hero, with one h1 and only the shown one within reach", () => {
  const slide = (id: number, link: null | string) => ({ alt: `اسلاید ${id}`, image: { ...logo, id }, link });
  const html = renderToStaticMarkup(
    <AppRouterContext.Provider value={router}><CartProvider><OverlayProvider>
      <LandingView contactChannels={[]} landing={{ ...landing, home: { ...landing.home, slides: [slide(1, "/shop"), slide(2, "/shop/c/labaniat"), slide(3, null)] } }} />
    </OverlayProvider></CartProvider></AppRouterContext.Provider>,
  );

  assert.equal((html.match(/<h1\b/g) ?? []).length, 1);
  assert.doesNotMatch(html, /data-landing-hero/);
  assert.match(html, /<a aria-hidden="false"[^>]*href="\/shop"/);
  assert.match(html, /<a aria-hidden="true"[^>]*tabindex="-1"[^>]*href="\/shop\/c\/labaniat"|<a[^>]*aria-hidden="true"[^>]*href="\/shop\/c\/labaniat"[^>]*tabindex="-1"/i);
  assert.match(html, /alt="اسلاید 3"/);
});

const secondVariants: HomeSection[] = [
  { key: "faq", variant: "hub" },
  { key: "articles", variant: "grid" },
  { key: "banner", variant: "overlay" },
  { key: "products", variant: "grid" },
  { key: "categories", variant: "grid" },
];

test("the order and the second variants of staff reach the page, and the arrow leads to the first section", () => {
  const html = render({}, secondVariants);

  assert.deepEqual(sectionIds(html), secondVariants.map(({ key }) => key));
  assert.match(html, /aria-label="ادامه صفحه"[^>]*href="#faq"/);
});

test("every heading that names a section exists once on the page, with one h1", () => {
  const html = render(goods);
  const names = [...html.matchAll(/<section\b[^>]*?aria-labelledby="([^"]+)"/g)].map(([, id]) => id);

  assert.equal(names.length, 7);
  for (const name of names) assert.equal(html.split(`id="${name}"`).length, 2, name);
  assert.equal((html.match(/<h1\b/g) ?? []).length, 1);
});

test("while the CMS does not answer, the page is what needs no data, and a banner has our photo", () => {
  const html = render({
    brands: [],
    categories: [],
    faqs: [],
    featuredProducts: [],
    latestArticles: [],
  }, [...landing.home.sections, { key: "banner", variant: "split" }]);

  assert.deepEqual(sectionIds(html), ["about", "banner"]);
  assert.match(html, /banner-default/);
});

test("the blue band keeps clear of the blue footer only when it comes last", () => {
  const band: HomeSection = { key: "products", variant: "band" };
  const about: HomeSection = { key: "about", variant: "story" };

  assert.match(render({}, [about, band]), /class="[^"]*\bmb-section\b[^"]*" id="products"/);
  assert.doesNotMatch(render({}, [about, band, { key: "faq", variant: "hub" }]), /\bmb-section\b/);
});
