"use client";

import { useMemo, useState } from "react";
import { Chip, InputGroup, Pagination } from "@heroui/react";
import { MagnifierIcon } from "@solar-icons/react/linear";
import { ArticleCard } from "@/components/features/articles/ArticleCard";
import { ArticlesCarousel } from "@/components/features/articles/ArticlesCarousel";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { formatNumber } from "@/lib/format";
import type { Article } from "@/types/article";

const POPULAR_ARTICLES_LIMIT = 6;
const ARTICLES_PAGE_SIZE = 6;
const CATEGORIES_PER_COLUMN = 15;

interface ArticlesCatalogClientProps {
  articles: Article[];
  categories: string[];
}

interface CategoryOption {
  value: string;
  label: string;
}

/**
 * Splits category filter items into columns of 15 items each (e.g. 150 items -> 10 columns).
 */
function chunkIntoColumns<T>(items: T[], size: number): T[][] {
  const columns: T[][] = [];
  for (let index = 0; index < items.length; index += size) {
    columns.push(items.slice(index, index + size));
  }
  return columns;
}

/**
 * Editorial hub displaying featured articles, category-based article carousels
 * (mirroring the home store shelf), and a searchable 3-column paginated articles grid.
 */
export function ArticlesCatalogClient({
  articles,
  categories,
}: ArticlesCatalogClientProps) {
  const [shelfCategory, setShelfCategory] = useState<string>(
    () => categories[0] ?? "",
  );
  const [selectedCategory, setSelectedCategory] = useState<string>("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [currentPage, setCurrentPage] = useState(1);

  const categoryOptions = useMemo<CategoryOption[]>(
    () => [
      { value: "all", label: "همه مقالات" },
      ...categories.map((category) => ({ value: category, label: category })),
    ],
    [categories],
  );

  const shelfCategoryColumns = useMemo(
    () => chunkIntoColumns(categories, CATEGORIES_PER_COLUMN),
    [categories],
  );

  const filterCategoryColumns = useMemo(
    () => chunkIntoColumns(categoryOptions, CATEGORIES_PER_COLUMN),
    [categoryOptions],
  );

  const popularArticles = useMemo(() => {
    const featured = articles.filter((article) => article.isFeatured);
    const rest = articles.filter((article) => !article.isFeatured);
    return [...featured, ...rest].slice(0, POPULAR_ARTICLES_LIMIT);
  }, [articles]);

  const activeShelfCategory = shelfCategory || categories[0] || "";
  const activeShelfArticles = useMemo(
    () =>
      articles.filter((article) => article.category === activeShelfCategory),
    [articles, activeShelfCategory],
  );

  const filteredArticles = useMemo(() => {
    const trimmed = searchQuery.trim().toLowerCase();
    return articles.filter((article) => {
      const matchesCategory =
        selectedCategory === "all" || article.category === selectedCategory;
      const matchesSearch =
        !trimmed ||
        article.title.toLowerCase().includes(trimmed) ||
        article.excerpt.toLowerCase().includes(trimmed) ||
        article.tags.some((tag) => tag.toLowerCase().includes(trimmed));
      return matchesCategory && matchesSearch;
    });
  }, [articles, selectedCategory, searchQuery]);

  const totalPages = Math.max(
    1,
    Math.ceil(filteredArticles.length / ARTICLES_PAGE_SIZE),
  );
  const safePage = Math.min(currentPage, totalPages);
  const paginatedArticles = filteredArticles.slice(
    (safePage - 1) * ARTICLES_PAGE_SIZE,
    safePage * ARTICLES_PAGE_SIZE,
  );

  const hasMultiColumnShelfCategories = shelfCategoryColumns.length > 1;
  const hasMultiColumnFilterCategories = filterCategoryColumns.length > 1;

  return (
    <div className="space-y-12">
      {/* بخش ۱: کارت مقالات محبوب */}
      <section aria-label="کارت مقالات برگزیده" className="space-y-5">
        <SectionHeading title="محبوب‌ترین مقالات" />

        <ArticlesCarousel
          articles={popularArticles}
          ariaLabel="کروسل محبوب‌ترین مقالات"
          slidesPerView={1.5}
        />
      </section>

      {/* بخش ۲: قفسه مقالات بر اساس دسته‌بندی (مشابه قفسه محصولات صفحه اصلی) */}
      {/* {categories.length > 0 ? (
        <section aria-label="مقالات بر اساس دسته‌بندی" className="space-y-5">
          <SectionHeading
            title="قفسه مقالات بر اساس دسته‌بندی"
            subtitle="انتخاب سریع مطالب تخصصی از هر دسته‌بندی"
          />

          {hasMultiColumnShelfCategories ? (
            <div className="flex items-start gap-3 overflow-x-auto pb-1 scrollbar-none">
              {shelfCategoryColumns.map((column, colIndex) => (
                <div
                  key={`shelf-col-${colIndex}`}
                  className="flex shrink-0 flex-col gap-2"
                >
                  {column.map((category) => {
                    const isActive = activeShelfCategory === category;
                    return (
                      <button
                        key={category}
                        type="button"
                        onClick={() => setShelfCategory(category)}
                        className="shrink-0 cursor-pointer border-0 bg-transparent p-0 text-right focus-visible:outline-none"
                      >
                        <Chip
                          size="lg"
                          variant={isActive ? "primary" : "soft"}
                          color={isActive ? "accent" : "default"}
                          className={`rounded-lg! px-4 py-2 text-xs font-bold transition-colors ${
                            isActive
                              ? "bg-primary text-primary-foreground"
                              : "bg-default/60 text-foreground hover:bg-primary/15"
                          }`}
                        >
                          {category}
                        </Chip>
                      </button>
                    );
                  })}
                </div>
              ))}
            </div>
          ) : (
            <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none">
              {categories.map((category) => {
                const isActive = activeShelfCategory === category;
                return (
                  <button
                    key={category}
                    type="button"
                    onClick={() => setShelfCategory(category)}
                    className="shrink-0 cursor-pointer border-0 bg-transparent p-0 focus-visible:outline-none"
                  >
                    <Chip
                      size="lg"
                      variant={isActive ? "primary" : "soft"}
                      color={isActive ? "accent" : "default"}
                      className={`rounded-lg! px-4 py-2 text-xs font-bold transition-colors ${
                        isActive
                          ? "bg-primary text-primary-foreground"
                          : "bg-default/60 text-foreground hover:bg-primary/15"
                      }`}
                    >
                      {category}
                    </Chip>
                  </button>
                );
              })}
            </div>
          )}

          {activeShelfArticles.length > 0 ? (
            <div className="space-y-3">
              <div className="flex items-center gap-2">
                <h3 className="text-base font-black text-foreground sm:text-xl">
                  {activeShelfCategory}
                </h3>
                <span className="rounded-full bg-default/60 px-2.5 py-0.5 text-[10px] font-bold text-muted sm:text-xs">
                  {formatNumber(activeShelfArticles.length)} مقاله
                </span>
              </div>

              <ArticlesCarousel
                articles={activeShelfArticles}
                ariaLabel={`کروسل مقالات دسته ${activeShelfCategory}`}
                slidesPerView={1.5}
              />
            </div>
          ) : null}
        </section>
      ) : null} */}

      {/* بخش ۳: لیست مقالات با فیلتر افقی اسکرول‌شونده، ستون سه‌تایی و صفحه‌بندی */}
      <section aria-label="لیست مقالات" className="space-y-5">
        <div className="flex flex-col items-center gap-3 text-center sm:flex-row sm:flex-wrap sm:items-end sm:justify-between sm:gap-4 sm:text-right">
          <SectionHeading title="لیست مقالات" />
          <span className="rounded-lg bg-default/60 px-3.5 py-2 text-xs font-bold text-primary">
            {formatNumber(filteredArticles.length)} مقاله
          </span>
        </div>

        <div className="flex flex-col gap-3 rounded-2xl bg-default/60 p-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="min-w-0 flex-1 overflow-hidden">
            {hasMultiColumnFilterCategories ? (
              <div className="flex items-start gap-2.5 overflow-x-auto py-1 scrollbar-none">
                {filterCategoryColumns.map((column, colIndex) => (
                  <div
                    key={`filter-col-${colIndex}`}
                    className="flex shrink-0 flex-col gap-2"
                  >
                    {column.map((option) => {
                      const isActive = selectedCategory === option.value;
                      return (
                        <button
                          key={option.value}
                          type="button"
                          onClick={() => {
                            setSelectedCategory(option.value);
                            setCurrentPage(1);
                          }}
                          className={`min-h-10 shrink-0 cursor-pointer whitespace-nowrap rounded-lg px-3.5 py-2 text-right text-xs font-bold transition-colors ${
                            isActive
                              ? "bg-primary text-primary-foreground"
                              : "bg-background text-foreground hover:bg-default/30"
                          }`}
                        >
                          {option.label}
                        </button>
                      );
                    })}
                  </div>
                ))}
              </div>
            ) : (
              <div className="flex flex-nowrap items-center gap-2 overflow-x-auto py-1 scrollbar-none">
                {categoryOptions.map((option) => {
                  const isActive = selectedCategory === option.value;
                  return (
                    <button
                      key={option.value}
                      type="button"
                      onClick={() => {
                        setSelectedCategory(option.value);
                        setCurrentPage(1);
                      }}
                      className={`min-h-10 shrink-0 cursor-pointer whitespace-nowrap rounded-lg px-3.5 py-2 text-center text-xs font-bold transition-colors ${
                        isActive
                          ? "bg-primary text-primary-foreground"
                          : "bg-background text-foreground hover:bg-default/30"
                      }`}
                    >
                      {option.label}
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          <div className="w-full shrink-0 sm:w-72">
            <InputGroup
              variant="secondary"
              className="w-full rounded-lg bg-background px-3.5"
            >
              <InputGroup.Prefix>
                <MagnifierIcon size={16} className="text-muted" />
              </InputGroup.Prefix>
              <InputGroup.Input
                aria-label="جستجو در مقالات"
                placeholder="جستجو در عنوان یا موضوع"
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setCurrentPage(1);
                }}
                className="w-full px-0 text-xs text-foreground placeholder:text-field-placeholder"
              />
            </InputGroup>
          </div>
        </div>

        {paginatedArticles.length > 0 ? (
          <>
            <div className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3">
              {paginatedArticles.map((article) => (
                <ArticleCard
                  key={article.id}
                  article={article}
                  variant="card"
                />
              ))}
            </div>

            {totalPages > 1 ? (
              <div className="flex w-full justify-center pt-2">
                <Pagination className="w-auto justify-center">
                  <Pagination.Content className="flex items-center justify-center gap-2 self-center">
                    <Pagination.Item>
                      <Pagination.Previous
                        onPress={() =>
                          setCurrentPage((page) => Math.max(1, page - 1))
                        }
                        className="min-h-11 rounded-lg bg-default/60 px-4 py-2.5 text-xs font-bold text-foreground"
                      >
                        قبلی
                      </Pagination.Previous>
                    </Pagination.Item>
                    {Array.from(
                      { length: totalPages },
                      (_, index) => index + 1,
                    ).map((page) => (
                      <Pagination.Item key={page}>
                        <Pagination.Link
                          isActive={safePage === page}
                          onPress={() => setCurrentPage(page)}
                          className={`h-11 w-11 rounded-lg text-xs font-bold ${
                            safePage === page
                              ? "bg-primary! text-primary-foreground! hover:bg-primary!"
                              : "bg-default/60 text-foreground"
                          }`}
                        >
                          {formatNumber(page)}
                        </Pagination.Link>
                      </Pagination.Item>
                    ))}
                    <Pagination.Item>
                      <Pagination.Next
                        onPress={() =>
                          setCurrentPage((page) =>
                            Math.min(totalPages, page + 1),
                          )
                        }
                        className="min-h-11 rounded-lg bg-default/60 px-4 py-2.5 text-xs font-bold text-foreground"
                      >
                        بعدی
                      </Pagination.Next>
                    </Pagination.Item>
                  </Pagination.Content>
                </Pagination>
              </div>
            ) : null}
          </>
        ) : (
          <div className="rounded-2xl bg-default/60 p-10 text-right text-sm text-muted">
            مقاله‌ای مطابق جستجوی شما یافت نشد.
          </div>
        )}
      </section>
    </div>
  );
}
