import { getArticleCategories, getArticles } from "@/modules/content/server";
import { Breadcrumb, SectionHeading } from "@/shared/ui";

import { ArticleCatalog } from "./_catalog.comp.client";
import { articlesPageSize } from "./_page-size.constants";
import { ArticlesCarousel } from "./carousel.comp.client";

/** The magazine: the popular articles in a row, then all of them. */
export async function ArticleListPage() {
  const [popular, first, categories] = await Promise.all([
    getArticles({ pageSize: articlesPageSize, sort: "popular" }),
    getArticles({ pageSize: articlesPageSize }),
    getArticleCategories(),
  ]);

  return (
    <div className="mx-auto max-w-7xl space-y-8 px-4 pb-8 sm:px-6">
      <Breadcrumb items={[{ href: "/", label: "خانه" }, { label: "مقالات و مجله" }]} />

      <div className="space-y-12">
        <section aria-label="کارت مقالات برگزیده" className="space-y-5">
          <SectionHeading as="h1" title="محبوب‌ترین مقالات" />
          <div data-page-frame="">
            <ArticlesCarousel articles={popular.items} label="کروسل محبوب‌ترین مقالات" />
          </div>
        </section>

        <ArticleCatalog categories={categories} first={first} />
      </div>
    </div>
  );
}
