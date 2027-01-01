import type { cmsOperations } from "@repo/contracts/cms";

import { legalPageKeys } from "@repo/schema/content/legal-pages";

import type { CMSOperationHandlers } from "@nexload-sdk/payload-operations/server";

import { toMedia } from "@/modules/catalog";
import { readStoreSettings, type StoreSettings } from "@/modules/settings";
import { relationId } from "@/shared/lib";

import { listPublishedArticles } from "./_article-listing.service";
import { articleCategoryProjection, articleDetailProjection } from "./_article.mapper";
import { getLanding } from "./_landing.operations";
import { readContactInfo } from "./contact-info.service";
import { readLegalPages } from "./legal-pages.service";
import { isEmptyRichText } from "./managed-global.service";

type ContentHandlers = CMSOperationHandlers<typeof cmsOperations>["content"];

// A badge is shown only when both its id and its code are set.
function trustBadge(id: string | null, code: string | null,) {
  return id !== null && code !== null ? { code, id, } : null;
}

function trustBadges(trust: StoreSettings["trust"],) {
  return {
    enamad: trustBadge(trust.enamadId, trust.enamadCode,),
    samandehi: trustBadge(trust.samandehiId, trust.samandehiCode,),
  };
}

export const contentHandlers: ContentHandlers = {
  async getArticle({ errors, input, req, }) {
    const result = await req.payload.find({
      collection: "articles",
      depth: 1,
      limit: 1,
      overrideAccess: false,
      req,
      where: {
        and: [
          { slug: { equals: input.slug, }, },
          { _status: { equals: "published", }, },
          { "category.active": { equals: true, }, }
        ],
      },
    });
    const article = result.docs[0];

    if (!article) throw errors.NOT_FOUND();

    return articleDetailProjection(article, req.url);
  },

  getLanding,

  async getLegalPage({ errors, input, req, }) {
    const pages = await readLegalPages(req,);
    const page = pages[input.key];

    if (isEmptyRichText(page.content,)) throw errors.NOT_FOUND();

    return {
      content: page.content,
      key: input.key,
      seoDescription: page.seoDescription,
      seoTitle: page.seoTitle,
      title: page.title,
      updatedOn: page.updatedOn,
    };
  },

  async getSiteChrome({ req, }) {
    const [categories, pages, settings, contactInfo] = await Promise.all([
      req.payload.find({
        collection: "categories",
        depth: 1,
        overrideAccess: false,
        pagination: false,
        req,
        sort: ["sortOrder", "title"],
        where: { active: { equals: true, }, },
      },),
      readLegalPages(req,),
      readStoreSettings(req,),
      readContactInfo(req,),
    ],);

    return {
      categories: categories.docs.map(({ id, image, parent, slug, title, },) => ({
        id,
        image: toMedia(image, req.url,),
        parentId: parent == null ? null : relationId(parent,),
        slug,
        title,
      }),),
      contactInfo,
      legalLinks: legalPageKeys
        .filter((key,) => !isEmptyRichText(pages[key].content,),)
        .map((key,) => ({ key, title: pages[key].title, }),),
      storeName: settings.storeName,
      trust: trustBadges(settings.trust,),
    };
  },

  async listArticleCategories({ req, }) {
    const result = await req.payload.find({
      collection: "article-categories",
      depth: 0,
      overrideAccess: false,
      pagination: false,
      req,
      sort: "title",
      where: { active: { equals: true, }, },
    });

    return result.docs.map(articleCategoryProjection);
  },

  async listArticles({ input, req, }) {
    return listPublishedArticles(req, input);
  },
};
