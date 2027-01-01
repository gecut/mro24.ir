import type { browserApi } from "@/shared/lib/client";

/** A page of the list of articles, as the shop answers it. */
export type ArticleListing = Awaited<ReturnType<typeof browserApi.content.listArticles>>;

export type ArticleCardData = ArticleListing["items"][number];
