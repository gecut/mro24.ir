import { notFound } from "next/navigation";

import { BRAND_NAME, formatNumber } from "@/shared/lib";
import { Breadcrumbs, Pagination } from "@/shared/ui";

import type { BlogSearchParams } from "./_search-params.util";

import { BlogEmptyState } from "./_empty-state.comp";
import { BlogCategoryStep, BlogSearch } from "./_filters.comp";
import { readBlogList } from "./_list.service.server";
import { blogHref } from "./_search-params.util";
import { BlogCard } from "./card.comp";

type BlogListProps = {
  applied: BlogSearchParams;
  /** A view of `/blogs/results`. A page number past the end then says so; an address of its own is a missing page. */
  isResults?: boolean;
};

export async function BlogListPage({ applied, isResults = false }: BlogListProps) {
  const { category, q } = applied;
  const { categories, result } = await readBlogList({ applied, isResults });

  if (!result) notFound();
  const [featured, ...articles] = result.items;
  const activeCategory = categories.find((item) => item.slug === category);
  // The editor's pick leads only the unfiltered first page; anywhere else every article is an equal cell.
  const leadsWithFeatured =
    featured !== undefined &&
    result.page === 1 &&
    category === undefined &&
    q === undefined;
  const gridArticles = leadsWithFeatured
    ? articles
    : featured
      ? [featured, ...articles]
      : [];

  return (
    <div className="site-container pt-header-clear pb-section">
      <Breadcrumbs
        items={
          activeCategory
            ? [
                { label: "خانه", href: "/" },
                { label: "مجله", href: "/blogs" },
                { label: activeCategory.title },
              ]
            : [{ label: "خانه", href: "/" }, { label: "مجله" }]
        }
      />
      <header className="mt-6 flex flex-wrap items-end justify-between gap-4">
        <div className="min-w-0">
          <h1 className="type-page-title text-balance wrap-anywhere">
            {activeCategory ? activeCategory.title : `مجله ${BRAND_NAME}`}
          </h1>
          <p className="type-body text-muted mt-1 max-w-xl text-pretty">
            راهنمای انتخاب، نکته‌های نگهداری و تازه‌های فروشگاه.
          </p>
        </div>
        <p className="type-label bg-surface-secondary text-accent rounded-soft-sm px-3.5 py-2 tabular-nums">
          {formatNumber(result.totalItems)} مقاله
        </p>
      </header>

      {/* One grey panel holds the topics and the search. */}
      <div className="bg-surface-secondary rounded-card mt-5 flex flex-col gap-3 p-3 sm:flex-row sm:items-center sm:justify-between">
        <BlogCategoryStep activeCategory={category} categories={categories} className="sm:flex-1" />
        <BlogSearch activeCategory={category} className="sm:w-72 sm:shrink-0" query={q} />
      </div>

      <section aria-labelledby="blog-results-heading" className="mt-5">
        <h2 className={q ? "type-body pb-4 font-semibold wrap-anywhere" : "sr-only"} id="blog-results-heading">
          {q ? `نتیجهٔ «${q}»` : `مقاله‌های ${activeCategory?.title ?? "مجله"}`}
        </h2>

        {result.items.length === 0 ? (
          <BlogEmptyState
            filtered={category !== undefined || q !== undefined}
          />
        ) : (
          <div className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3">
            {leadsWithFeatured ? (
              <div className="col-span-full">
                <BlogCard article={featured} featured titleAs="h3" />
              </div>
            ) : null}
            {gridArticles.map((article) => (
              <BlogCard key={String(article.id)} article={article} />
            ))}
          </div>
        )}
        <Pagination
          className="mt-10"
          currentPage={result.page}
          hrefFor={(page) => blogHref({ ...applied, page })}
          totalPages={result.totalPages}
        />
      </section>
    </div>
  );
}
