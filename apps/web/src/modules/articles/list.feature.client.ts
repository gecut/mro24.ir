"use client";

import { useEffect, useRef, useState } from "react";

import type { Tell } from "@/shared/lib";

import { browserApi, readableApiError } from "@/shared/lib/client";

import type { ArticleListing } from "./_article.types";

import { articlesPageSize } from "./_page-size.constants";

type ArticleView = { category: null | string; page: number; search: string };

const firstView: ArticleView = { category: null, page: 1, search: "" };
const typingPauseMs = 250;

const keyOf = ({ category, page, search }: ArticleView) => JSON.stringify([category, page, search.trim()]);

/**
 * The list of articles as the visitor filters it in place. `first` is the stored first page of all articles; every other view
 * comes from the shop, and the last list stays until it is there. `tell` says that a view could not be loaded.
 */
export function useArticleList(first: ArticleListing, tell: Tell) {
  const [view, setView] = useState(firstView);
  const [answer, setAnswer] = useState<{ key: string; listing: ArticleListing } | null>(null);
  const answers = useRef(new Map<string, ArticleListing>());
  const tellRef = useRef(tell);
  const key = keyOf(view);
  const isFirst = key === keyOf(firstView);

  useEffect(() => {
    tellRef.current = tell;
  });

  useEffect(() => {
    if (isFirst) return;
    let isCurrent = true;
    const known = answers.current.get(key);
    const [category, page, query] = JSON.parse(key) as [null | string, number, string];

    async function load() {
      try {
        const listing = await browserApi.content.listArticles({
          page,
          pageSize: articlesPageSize,
          ...(category === null ? {} : { categorySlug: category }),
          ...(query === "" ? {} : { query }),
        });

        answers.current.set(key, listing);
        if (isCurrent) setAnswer({ key, listing });
      } catch (error) {
        if (isCurrent) tellRef.current({ description: readableApiError(error), title: "مقاله‌ها بارگذاری نشد", tone: "danger" });
      }
    }

    // Only typing waits: a press on a category or a page is a whole wish.
    const timer = setTimeout(() => {
      if (known) setAnswer({ key, listing: known });
      else void load();
    }, known || query === "" ? 0 : typingPauseMs);

    return () => {
      isCurrent = false;
      clearTimeout(timer);
    };
  }, [isFirst, key]);

  const listing = isFirst ? first : (answer?.listing ?? first);

  return {
    articles: listing.items,
    category: view.category,
    page: Math.min(view.page, Math.max(1, listing.totalPages)),
    search: view.search,
    /** Null shows every article. */
    selectCategory: (category: null | string) => setView((current) => ({ ...current, category, page: 1 })),
    setPage: (page: number) => setView((current) => ({ ...current, page })),
    setSearch: (search: string) => setView((current) => ({ ...current, page: 1, search })),
    totalItems: listing.totalItems,
    totalPages: listing.totalPages,
  };
}
