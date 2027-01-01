import type { PayloadRequest } from "payload";

import { cmsOperations } from "@repo/contracts/cms";

import type { CMSOperationHandlers } from "@nexload-sdk/payload-operations/server";

import { catalogHandlers, loadBestSellers, loadOffers } from "@/modules/catalog";
import { readTestimonials } from "@/modules/reviews";
import { cmsEnv } from "@/shared/lib";

import { listPublishedArticles } from "./_article-listing.service";
import { readHomePage } from "./_home-page.service";
import { isPreviewToken } from "./_preview-token.service";

type GetLanding = CMSOperationHandlers<typeof cmsOperations>["content"]["getLanding"];

/** The most products of one shelf; the rest is behind «مشاهده همه». */
const SHELF_SIZE = 10;

function newestProducts(req: PayloadRequest, category: string) {
  return catalogHandlers.listStorefrontProducts({
    errors: {},
    input: { brands: [], category, inStock: false, onSale: false, page: 1, pageSize: SHELF_SIZE, sort: "newest" },
    operation: {
      definition: cmsOperations.catalog.listStorefrontProducts,
      name: "catalog.listStorefrontProducts",
      path: "/commerce/catalog/listStorefrontProducts",
    },
    req,
  });
}

async function homeCategories(req: PayloadRequest) {
  const { categories } = await catalogHandlers.listStorefrontFacets({
    errors: {},
    input: {},
    operation: {
      definition: cmsOperations.catalog.listStorefrontFacets,
      name: "catalog.listStorefrontFacets",
      path: "/commerce/catalog/listStorefrontFacets",
    },
    req,
  });

  return categories.filter((category) => category.showOnHome);
}

/** The first category of the home page and its products; null while the page shows none. */
async function readFirstShelf(req: PayloadRequest, categorySlug: string | undefined) {
  if (categorySlug === undefined) return null;
  const { items, totalItems } = await newestProducts(req, categorySlug);

  return { categorySlug, products: items, totalItems };
}

/** The content of the home page; what stands around it comes with `getSiteChrome`. With a valid `previewToken` only the page itself is the draft; the rest is as on the site. */
export const getLanding: GetLanding = async ({ errors, input, req }) => {
  const { previewToken: token } = input;

  // Before any read, so a bad token learns nothing.
  if (token !== undefined && !isPreviewToken({ now: Date.now(), secret: cmsEnv.payloadSecret, token })) {
    throw errors.FORBIDDEN();
  }
  const now = new Date();
  const categories = await homeCategories(req);
  const [home, firstShelf, articles, faqs, offers, bestSellers, testimonials] = await Promise.all([
    readHomePage(req, { isPreview: token !== undefined }),
    readFirstShelf(req, categories[0]?.slug),
    listPublishedArticles(req, { page: 1, pageSize: 6, sort: "popular" }),
    req.payload.find({
      collection: "faqs",
      depth: 0,
      limit: 20,
      overrideAccess: false,
      req,
      sort: "sortOrder",
      where: { published: { equals: true } },
    }),
    loadOffers(req, now),
    loadBestSellers(req, now),
    readTestimonials(req),
  ]);

  return {
    bestSellers,
    categories,
    faqs: faqs.docs.map(({ answer, id, question }) => ({ answer, id, question })),
    firstShelf,
    home,
    latestArticles: articles.items,
    offers,
    testimonials,
  };
};
