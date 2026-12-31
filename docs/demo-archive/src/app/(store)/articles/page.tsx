import { Breadcrumb } from "@/components/ui/Breadcrumb";
import { ArticlesCatalogClient } from "@/components/features/articles/ArticlesCatalogClient";
import { getArticleCategories, getArticles } from "@/services/article.service";

export default function ArticlesPage() {
  const articles = getArticles();
  const categories = getArticleCategories();

  return (
    <div className="mx-auto max-w-7xl space-y-8 px-4 pb-8 sm:px-6">
      <Breadcrumb
        items={[{ label: "خانه", href: "/" }, { label: "مقالات و مجله" }]}
      />

      <ArticlesCatalogClient articles={articles} categories={categories} />
    </div>
  );
}
