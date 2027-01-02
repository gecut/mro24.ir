"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useRef, useState } from "react";

import type { Tell } from "@/shared/lib";

import { apiQueries, readableApiError } from "@/shared/lib/client";

import type { ArticleListing } from "./_article.types";

import { articlesPageSize } from "./_page-size.constants";

type ArticleView = { category: null | string; page: number; search: string };

const firstView: ArticleView = { category: null, page: 1, search: "" };
const typingPauseMs = 250;
const viewLifetimeMs = 5 * 60_000;

const keyOf = ({ category, page, search }: ArticleView) => JSON.stringify([category, page, search.trim()]);

const optionsOf = ({ category, page, search }: ArticleView) => {
  const query = search.trim();

  return apiQueries.content.listArticles.queryOptions({
    input: { page, pageSize: articlesPageSize, ...(category === null ? {} : { categorySlug: category }), ...(query === "" ? {} : { query }) },
  });
};

/**
 * The list of articles as the visitor filters it in place. `first` is the stored first page of all articles; every other view
 * comes from the shop, and the last list stays until it is there. `tell` says that a view could not be loaded.
 */
export function useArticleList(first: ArticleListing, tell: Tell) {
  const client = useQueryClient();
  // `view` is what the visitor chose and typed, `asked` is what the shop is asked for: it follows typed words after a pause.
  const [{ asked, view }, setViews] = useState({ asked: firstView, view: firstView });
  const [last, setLast] = useState<ArticleListing | null>(null);
  const told = useRef<Error | null>(null);
  const viewKey = keyOf(view);
  const isFirst = viewKey === keyOf(firstView);
  const isAsked = viewKey === keyOf(asked);
  const isCurrent = !isFirst && isAsked;
  const { data, error, isFetching } = useQuery({
    ...optionsOf(asked),
    // Off while words are typed, so a view that failed is asked again when its words are typed again.
    enabled: isCurrent,
    staleTime: viewLifetimeMs,
  });
  const answer = isCurrent ? data : undefined;

  // This is what keeps the list on the screen while the next view is on its way, and when that view fails.
  if (answer && answer !== last) setLast(answer);

  useEffect(() => {
    if (isAsked) return;
    const known = client.getQueryState(optionsOf(view).queryKey);
    // Emptied words, and a view with a fresh answer, do not wait.
    const isAtOnce = view.search.trim() === "" || (known?.status === "success" && Date.now() - known.dataUpdatedAt < viewLifetimeMs);
    const timer = setTimeout(() => setViews((current) => ({ ...current, asked: current.view })), isAtOnce ? 0 : typingPauseMs);

    return () => clearTimeout(timer);
  }, [client, isAsked, view]);

  useEffect(() => {
    // By the error itself: a part that is shown again runs this once more for the same failure.
    if (!isCurrent || isFetching || !error || data !== undefined || told.current === error) return;
    told.current = error;
    tell({ description: readableApiError(error), title: "مقاله‌ها بارگذاری نشد", tone: "danger" });
  }, [data, error, isCurrent, isFetching, tell]);

  const listing = isFirst ? first : (answer ?? last ?? first);
  /** A press is a whole wish: it is asked at once. */
  const choose = (change: Partial<ArticleView>) => setViews((current) => {
    const next = { ...current.view, ...change };

    return { asked: next, view: next };
  });

  return {
    articles: listing.items,
    category: view.category,
    page: Math.min(view.page, Math.max(1, listing.totalPages)),
    search: view.search,
    /** Null shows every article. */
    selectCategory: (category: null | string) => choose({ category, page: 1 }),
    setPage: (page: number) => choose({ page }),
    setSearch: (search: string) => setViews((current) => ({ ...current, view: { ...current.view, page: 1, search } })),
    totalItems: listing.totalItems,
    totalPages: listing.totalPages,
  };
}
