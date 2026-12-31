import { CACHE_TAGS } from "@repo/contracts/cache-tags";
import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { unstable_rethrow } from "next/navigation";
import { connection } from "next/server";

import { isPossibleSlug, safeDecodeSlug } from "@/shared/lib";
import { cms, isProductionBuild, logWebError } from "@/shared/lib/server";
import { isDefinedError } from "@nexload-sdk/payload-operations/errors";

import type { LegalPageKey, SiteChrome } from "./site-chrome.types";

import { fallbackSiteChrome } from "./site-chrome-fallback.constants";

export type { SiteChrome } from "./site-chrome.types";

type Landing = Awaited<ReturnType<typeof cms.operations.content.getLanding>>;

// The last answers of the CMS, for the time it does not answer. They are the only ones that a running shop shows instead: a
// neutral fallback would be stored over good pages. Without a last answer the read fails, and Next.js keeps the page that
// it has. The neutral fallback belongs to `next build`, which reaches no CMS. One process serves the shop.
let lastLanding: Landing | null = null;
let lastSiteChrome: SiteChrome | null = null;

const buildLanding: Landing = {
  bestSellers: [],
  categories: [],
  faqs: [],
  firstShelf: null,
  home: { bandText: null, slides: [] },
  latestArticles: [],
  offers: [],
  testimonials: [],
};

export async function getLandingData() {
  "use cache";

  cacheTag(
    CACHE_TAGS.storefront,
    CACHE_TAGS.global("home-page"),
    CACHE_TAGS.products,
    // The offers follow prices and stock, the best sellers stock and sales.
    CACHE_TAGS.productPrices,
    CACHE_TAGS.productStock,
    CACHE_TAGS.productSales,
    CACHE_TAGS.brands,
    CACHE_TAGS.categories,
    CACHE_TAGS.articles,
    CACHE_TAGS.articleCategories,
    CACHE_TAGS.faqs,
    CACHE_TAGS.testimonials,
  );

  const startedAt = performance.now();

  try {
    lastLanding = await cms.operations.content.getLanding({});
    cacheLife("catalog");
    const { bestSellers, firstShelf, offers } = lastLanding;

    cacheTag(...new Set([...bestSellers, ...(firstShelf?.products ?? []), ...offers].map(({ id }) => CACHE_TAGS.productCard(id))));

    return lastLanding;
  } catch (error) {
    const answer = lastLanding ?? (isProductionBuild() ? buildLanding : null);

    if (answer === null) throw error;
    // The only profile of this answer: of several the shortest wins, and this one must never expire (next.config.ts).
    cacheLife("fallback");
    logWebError(
      {
        component: "content",
        durationMs: Math.round(performance.now() - startedAt),
        event: "content.landing.failed",
      },
      error,
      "Landing data unavailable; using the last one",
    );

    return answer;
  }
}

/** The draft of the home page, or why there is none: `denied` is a bad or old token. */
export type LandingPreview =
  | { landing: Awaited<ReturnType<typeof cms.operations.content.getLanding>>; state: "ready" }
  | { state: "denied" }
  | { state: "unavailable" };

/** Reads the home page draft for the panel preview. Never cached: every refresh must show the last save. */
export async function getLandingPreview(previewToken: string): Promise<LandingPreview> {
  await connection();
  const startedAt = performance.now();

  try {
    return { landing: await cms.operations.content.getLanding({ previewToken }), state: "ready" };
  } catch (error) {
    unstable_rethrow(error);
    if (isDefinedError(error, "FORBIDDEN")) return { state: "denied" };
    logWebError(
      {
        component: "content",
        durationMs: Math.round(performance.now() - startedAt),
        event: "content.landing_preview.failed",
      },
      error,
      "Home page preview unavailable",
    );

    return { state: "unavailable" };
  }
}

export async function getSiteChrome(): Promise<SiteChrome> {
  "use cache";

  cacheTag(
    CACHE_TAGS.storefront,
    CACHE_TAGS.categories,
    CACHE_TAGS.contactInfo,
    CACHE_TAGS.global("legal-pages"),
    CACHE_TAGS.storeSettings,
  );

  const startedAt = performance.now();

  try {
    lastSiteChrome = await cms.operations.content.getSiteChrome({});
    cacheLife("content");

    return lastSiteChrome;
  } catch (error) {
    const answer = lastSiteChrome ?? (isProductionBuild() ? fallbackSiteChrome : null);

    if (answer === null) throw error;
    // The only profile of this answer: of several the shortest wins, and this one must never expire (next.config.ts).
    cacheLife("fallback");
    logWebError(
      {
        component: "content",
        durationMs: Math.round(performance.now() - startedAt),
        event: "content.site_chrome.failed",
      },
      error,
      "Site chrome unavailable; using the last one",
    );

    return answer;
  }
}

// Only a missing page becomes `null`; any other failure propagates so the cache never stores it as a 404.
export async function getLegalPage(key: LegalPageKey) {
  "use cache";

  cacheLife("content");
  cacheTag(CACHE_TAGS.storefront, CACHE_TAGS.global("legal-pages"));

  try {
    return await cms.operations.content.getLegalPage({ key });
  } catch (error) {
    if (isDefinedError(error, "NOT_FOUND")) return null;
    throw error;
  }
}

// Only a missing article becomes `null`, as above.
export async function getArticle(slug: string) {
  "use cache";

  cacheLife("content");
  const cleanSlug = safeDecodeSlug(slug);
  cacheTag(CACHE_TAGS.storefront, CACHE_TAGS.article(cleanSlug), CACHE_TAGS.articleCategories);
  if (!isPossibleSlug(cleanSlug)) return null;

  try {
    return await cms.operations.content.getArticle({ slug: cleanSlug });
  } catch (error) {
    if (isDefinedError(error, "NOT_FOUND")) return null;
    throw error;
  }
}

type ArticlesQuery = { page?: number; pageSize?: number; sort?: "newest" | "popular" };

/** A list of articles for the stored pages; the visitor's own searches run in the browser. `popular`: the chosen ones first. */
export async function getArticles({ page = 1, pageSize = 12, sort = "newest" }: ArticlesQuery = {}) {
  "use cache";

  cacheLife("content");
  cacheTag(CACHE_TAGS.storefront, CACHE_TAGS.articles, CACHE_TAGS.articleCategories);

  return cms.operations.content.listArticles({ page, pageSize, sort });
}

export async function getArticleCategories() {
  "use cache";

  cacheLife("content");
  cacheTag(CACHE_TAGS.storefront, CACHE_TAGS.articles, CACHE_TAGS.articleCategories);

  return cms.operations.content.listArticleCategories({});
}
