"use client";

import { InputGroup, Pagination } from "@heroui/react";
import { Magnifier } from "@solar-icons/react-perf/category/search/Linear";

import { formatNumber } from "@/shared/lib";
import { SectionHeading, showToast } from "@/shared/ui";

import type { ArticleListing } from "./_article.types";

import { chunkIntoColumns } from "./_columns.util";
import { ArticleCard } from "./card.comp";
import { useArticleList } from "./list.feature.client";

export type ArticleCatalogProps = {
  categories: ReadonlyArray<{ slug: string; title: string }>;
  /** The stored first page of all articles. */
  first: ArticleListing;
};

const categoriesPerColumn = 15;
const stepClassName = "min-h-11 rounded-lg bg-default/60 px-4 py-2.5 text-xs font-bold text-foreground";

/** All articles with their categories, the search and the pages. Everything changes in place. */
export function ArticleCatalog({ categories, first }: ArticleCatalogProps) {
  const { articles, category, page, search, selectCategory, setPage, setSearch, totalItems, totalPages } = useArticleList(first, showToast);
  const options = [{ slug: null, title: "همه مقالات" }, ...categories];
  const columns = chunkIntoColumns(options, categoriesPerColumn);
  const hasColumns = columns.length > 1;

  const optionButton = ({ slug, title }: (typeof options)[number]) => (
    <button
      key={slug ?? "all"}
      aria-pressed={category === slug}
      className={`min-h-10 shrink-0 cursor-pointer whitespace-nowrap rounded-lg px-3.5 py-2 text-xs font-bold transition-colors ${
        hasColumns ? "text-right" : "text-center"
      } ${category === slug ? "bg-primary text-primary-foreground" : "bg-background text-foreground hover:bg-default/30"}`}
      onClick={() => selectCategory(slug)}
      type="button"
    >
      {title}
    </button>
  );

  return (
    <section aria-label="لیست مقالات" className="space-y-5">
      <div className="flex flex-col items-center gap-3 text-center sm:flex-row sm:flex-wrap sm:items-end sm:justify-between sm:gap-4 sm:text-right">
        <SectionHeading title="لیست مقالات" />
        <span className="rounded-lg bg-default/60 px-3.5 py-2 text-xs font-bold text-primary">{formatNumber(totalItems)} مقاله</span>
      </div>

      <div className="flex flex-col gap-3 rounded-2xl bg-default/60 p-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0 flex-1 overflow-hidden">
          {hasColumns ? (
            <div className="flex items-start gap-2.5 overflow-x-auto py-1 scrollbar-none">
              {columns.map((column, index) => (
                <div key={index} className="flex shrink-0 flex-col gap-2">
                  {column.map(optionButton)}
                </div>
              ))}
            </div>
          ) : (
            <div className="flex flex-nowrap items-center gap-2 overflow-x-auto py-1 scrollbar-none">{options.map(optionButton)}</div>
          )}
        </div>

        <div className="w-full shrink-0 sm:w-72">
          <InputGroup className="w-full rounded-lg bg-background px-3.5" variant="secondary">
            <InputGroup.Prefix>
              <Magnifier className="text-muted" size={16} />
            </InputGroup.Prefix>
            <InputGroup.Input
              aria-label="جستجو در مقالات"
              className="w-full px-0 text-xs text-foreground placeholder:text-field-placeholder"
              onChange={(event) => setSearch(event.target.value)}
              placeholder="جستجو در عنوان یا موضوع"
              value={search}
            />
          </InputGroup>
        </div>
      </div>

      {articles.length > 0 ? (
        <>
          <div className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3">
            {articles.map((article) => (
              <ArticleCard key={article.id} article={article} />
            ))}
          </div>

          {totalPages > 1 ? (
            <div className="flex w-full justify-center pt-2">
              <Pagination aria-label="صفحه‌های مقالات" className="w-auto justify-center">
                <Pagination.Content className="flex items-center justify-center gap-2 self-center">
                  <Pagination.Item>
                    <Pagination.Previous className={stepClassName} onPress={() => setPage(Math.max(1, page - 1))}>
                      قبلی
                    </Pagination.Previous>
                  </Pagination.Item>
                  {Array.from({ length: totalPages }, (_, index) => index + 1).map((number) => (
                    <Pagination.Item key={number}>
                      <Pagination.Link
                        className={`h-11 w-11 rounded-lg text-xs font-bold ${
                          number === page
                            ? "bg-primary! text-primary-foreground! hover:bg-primary!"
                            : "bg-default/60 text-foreground"
                        }`}
                        isActive={number === page}
                        onPress={() => setPage(number)}
                      >
                        {formatNumber(number)}
                      </Pagination.Link>
                    </Pagination.Item>
                  ))}
                  <Pagination.Item>
                    <Pagination.Next className={stepClassName} onPress={() => setPage(Math.min(totalPages, page + 1))}>
                      بعدی
                    </Pagination.Next>
                  </Pagination.Item>
                </Pagination.Content>
              </Pagination>
            </div>
          ) : null}
        </>
      ) : (
        <div className="rounded-2xl bg-default/60 p-10 text-right text-sm text-muted">مقاله‌ای مطابق جستجوی شما یافت نشد.</div>
      )}
    </section>
  );
}
