import assert from "node:assert/strict";
import test from "node:test";

import { QueryClientProvider } from "@tanstack/react-query";
import { runLook } from "@test/run-look";
import { AppRouterContext } from "next/dist/shared/lib/app-router-context.shared-runtime";
import { renderToStaticMarkup } from "react-dom/server";

import { CartProvider } from "@/modules/carts/features";
import { shopQueryClient } from "@/shared/lib/client";
import { OverlayProvider } from "@/shared/ui";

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
const image = { alt: "", height: 100, id: 1, url: "/media/slide.webp", width: 210 };
const createdAt = "2026-01-01T00:00:00.000Z";

const card = (id: number, title: string): LandingData["bestSellers"][number] => ({
  brand: null,
  createdAt,
  hasTierPricing: false,
  hoverImage: null,
  id,
  image: null,
  inStock: true,
  priceChange: null,
  prices: { basePrice: null, discountPercent: null, maximumPrice: 480_000, minimumPrice: 480_000, minimumTierPrice: null, quantityPrices: [] },
  slug: `product-${id}`,
  soleVariant: null,
  title,
});
const category = (id: number, title: string): LandingData["categories"][number] =>
  ({ description: null, id, image: null, parentId: null, seoDescription: null, seoTitle: null, showOnHome: true, slug: `family-${id}`, title });

const empty: LandingData = {
  bestSellers: [],
  categories: [],
  faqs: [],
  firstShelf: null,
  home: { bandText: null, slides: [] },
  latestArticles: [],
  offers: [],
  testimonials: [],
};
const full: LandingData = {
  bestSellers: [card(1, "برنج")],
  categories: [category(1, "لبنیات"), category(2, "خواربار")],
  faqs: [{ answer: { root: { children: [] } }, id: 1, question: "چطور سفارش بدهم؟" }],
  firstShelf: { categorySlug: "family-1", products: [card(2, "شیر")], totalItems: 1 },
  home: { bandText: "ارسال هم رایگان است", slides: [{ alt: "اسلاید ۱", image, link: "/shop" }, { alt: "اسلاید ۲", image: { ...image, id: 2 }, link: null }] },
  latestArticles: [
    {
      category: { description: null, id: 1, slug: "guide", title: "راهنما" },
      excerpt: "چند نکته",
      featured: false,
      featuredImage: null,
      id: 1,
      publishedAt: null,
      readingMinutes: 3,
      slug: "guide",
      title: "نگهداری لبنیات",
    },
  ],
  offers: [{ ...card(3, "روغن"), saleEndsAt: "2999-01-01T00:00:00.000Z" }],
  testimonials: [1, 2, 3].map((id) => ({ authorName: `خریدار ${id}`, isBuyer: id === 1, body: "تازه بود", city: id === 1 ? "ساری" : null, createdAt, id, rating: 4 })),
};

const page = (landing: LandingData) => (
  <QueryClientProvider client={shopQueryClient()}>
    <AppRouterContext.Provider value={router}><CartProvider><OverlayProvider><LandingView landing={landing} /></OverlayProvider></CartProvider></AppRouterContext.Provider>
  </QueryClientProvider>
);
const sections = (landing: LandingData) =>
  [...renderToStaticMarkup(page(landing)).matchAll(/<section\b[^>]*?aria-label="([^"]+)"/g)].map(([, name]) => name);

test("the page has its fixed order, under one h1", () => {
  assert.deepEqual(sections(full), [
    "بنرهای معرفی هایپرمارکت مستر اُ",
    "دسته‌بندی‌ها",
    "آفر موقت و تخفیف‌های ویژه",
    "قفسه محصولات فروشگاه",
    "داستان فروشگاه مستر اُ",
    "محصولات پرفروش اخیر",
    "مجله و مقالات مستر اُ",
    "نظرات مشتریان",
    "سوالات متداول",
    "ثبت نظر مشتری",
  ]);
  assert.equal((renderToStaticMarkup(page(full)).match(/<h1\b/g) ?? []).length, 1);
});

test("a section without content is not on the page, and the form for a review always is", () => {
  assert.deepEqual(sections(empty), ["ثبت نظر مشتری"]);
});

test("the reviews move in two rows, and a screen reader hears each of them once a row", () => {
  const html = renderToStaticMarkup(page(full));

  assert.deepEqual([...html.matchAll(/data-marquee-direction="(\w+)"/g)].map(([, direction]) => direction), ["ltr", "rtl"]);
  assert.equal(html.split("خریدار 1</p>").length - 1, 4);
  assert.equal(html.split('aria-hidden="true" class="flex shrink-0"').length - 1, 6);
  assert.match(html, /مشتری مستر اُ/);
});

test("a press on another category changes the shelf in place", async () => {
  const listing = { items: [card(9, "ماکارونی")], page: 1, pageSize: 10, totalItems: 1, totalPages: 1 };
  const look = await runLook(
    <CartProvider><OverlayProvider><LandingView landing={{ ...empty, categories: full.categories, firstShelf: full.firstShelf }} /></OverlayProvider></CartProvider>,
    { answers: { "GET /catalog/products": listing } },
  );

  assert.match(look.text(), /شیر/);
  await look.press("خواربار");

  assert.match(look.text(), /ماکارونی/);
  assert.doesNotMatch(look.text(), /شیر/);
  assert.deepEqual(look.router, []);
  await look.close();
});
