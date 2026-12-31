import assert from "node:assert/strict";
import test from "node:test";

import type { LandingData } from "./_data.types";

import { composeHome, type HomeSection } from "./_composition.util";

const logo = { alt: "نشان", height: 100, id: 1, url: "/media/logo.webp", width: 200 };

const landing: LandingData = {
  bestSellers: [],
  brands: [1, 2, 3].map((id) => ({ id, logo, slug: `brand-${id}`, title: `برند ${id}` })),
  categories: [
    {
      description: null,
      id: 1,
      image: null,
      parentId: null,
      seoDescription: null,
      seoTitle: null,
      showOnHome: true,
      slug: "caps",
      title: "کپ",
    },
  ],
  faqs: [{ answer: { root: {} }, category: "general", id: 1, question: "چطور سفارش بدهم؟" }],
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
      prices: {
        basePrice: null,
        discountPercent: null,
        maximumPrice: 1,
        minimumPrice: 1,
        minimumTierPrice: null,
        quantityPrices: [],
      },
      rating: null,
      slug: "cap",
      soleVariant: null,
      title: "کپ",
    },
  ],
  home: { bannerImage: null, heroVariant: "full", sections: [], slides: [] },
  latestArticles: [
    {
      category: { description: null, id: 1, slug: "guide", title: "راهنما" },
      excerpt: "متن",
      featuredImage: null,
      id: 1,
      publishedAt: null,
      slug: "guide",
      title: "راهنما",
    },
  ],
  offers: [],
};

const allSections: HomeSection[] = [
  { key: "about", variant: "story" },
  { key: "brands", variant: "marquee" },
  { key: "categories", variant: "tiles" },
  { key: "products", variant: "band" },
  { key: "banner", variant: "split" },
  { key: "articles", variant: "carousel" },
  { key: "faq", variant: "hub" },
];

function compose(sections: HomeSection[], changes: Partial<LandingData> = {}) {
  return composeHome({ ...landing, ...changes, home: { ...landing.home, sections } });
}

test("the sections stand in the order of staff", () => {
  assert.deepEqual(compose(allSections.toReversed()), allSections.toReversed());
});

test("a section without content is not drawn", () => {
  const sections = compose(
    [
      { key: "categories", variant: "tiles" },
      { key: "products", variant: "band" },
      { key: "articles", variant: "carousel" },
      { key: "faq", variant: "hub" },
    ],
    { categories: [], faqs: [], latestArticles: [] },
  );

  assert.deepEqual(sections.map(({ key }) => key), ["products"]);
});

test("the brands need three logos", () => {
  const brandSection: HomeSection[] = [{ key: "brands", variant: "marquee" }];

  assert.equal(compose(brandSection).length, 1);
  assert.equal(compose(brandSection, { brands: landing.brands.slice(0, 2) }).length, 0);
});

test("the default page without data keeps our own sections", () => {
  const sections = compose(allSections, {
    brands: [],
    categories: [],
    faqs: [],
    featuredProducts: [],
    latestArticles: [],
  });

  assert.deepEqual(sections.map(({ key }) => key), ["about", "banner"]);
});
