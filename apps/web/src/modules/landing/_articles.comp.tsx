import { match } from "ts-pattern";

import { BlogCard } from "@/modules/articles";
import { BRAND_NAME } from "@/shared/lib";
import { SectionHeader } from "@/shared/ui";

import type { HomeSection } from "./_composition.util";
import type { LandingData } from "./_data.types";

import { SectionLink } from "./_section-link.comp";

type LatestArticlesSectionProps = {
  articles: LandingData["latestArticles"];
  variant: Extract<HomeSection, { key: "articles" }>["variant"];
};

type ArticleListProps = Pick<LatestArticlesSectionProps, "articles">;

/** A row to swipe, one and a half cards on a phone; from lg the three newest side by side. */
function ArticleRow({ articles }: ArticleListProps) {
  return (
    <div className="site-container">
      <ul className="hide-scrollbar -mx-4 flex snap-x scroll-px-4 gap-3 overflow-x-auto overscroll-x-contain px-4 sm:mx-0 sm:scroll-px-0 sm:gap-4 sm:px-0 lg:grid lg:grid-cols-3 lg:*:nth-[n+4]:hidden">
        {articles.map((article) => (
          <li key={article.id} className="carousel-slide-width shrink-0 snap-start sm:w-80 lg:w-auto">
            <BlogCard article={article} />
          </li>
        ))}
      </ul>
    </div>
  );
}

/** The columns of the magazine page. */
function ArticleGrid({ articles }: ArticleListProps) {
  return (
    <ul className="site-container grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-3">
      {articles.map((article) => (
        <li key={article.id} className="min-w-0">
          <BlogCard article={article} />
        </li>
      ))}
    </ul>
  );
}

export function LatestArticlesSection({
  articles,
  variant,
}: LatestArticlesSectionProps) {
  if (articles.length === 0) return null;

  return (
    <section
      aria-labelledby="latest-articles-heading"
      className="py-section scroll-mt-header grid grid-cols-1 gap-6"
      id="articles"
    >
      <div className="site-container">
        <SectionHeader
          actions={<SectionLink href="/blogs">همه مقاله‌ها</SectionLink>}
          id="latest-articles-heading"
          title={`مجله ${BRAND_NAME}`}
        />
      </div>

      {match(variant)
        .with("carousel", () => <ArticleRow articles={articles} />)
        .with("grid", () => <ArticleGrid articles={articles} />)
        .exhaustive()}
    </section>
  );
}
