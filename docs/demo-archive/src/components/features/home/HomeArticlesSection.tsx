import Link from "next/link";
import { ArticlesCarousel } from "@/components/features/articles/ArticlesCarousel";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { formatNumber } from "@/lib/format";
import type { Article } from "@/types/article";

interface HomeArticlesSectionProps {
  articles: Article[];
  totalArticlesCount?: number;
}

export function HomeArticlesSection({
  articles,
  totalArticlesCount,
}: HomeArticlesSectionProps) {
  if (articles.length === 0) return null;

  const remainingCount = Math.max(
    0,
    (totalArticlesCount ?? articles.length) - articles.length,
  );

  return (
    <section
      aria-label="مجله و مقالات مستر اُ"
      className="section-animate mx-auto max-w-7xl space-y-6 px-4 sm:px-6"
    >
      <SectionHeading
        title="مجله و مقالات مستر اُ"
        subtitle="محبوب‌ترین مطالب آموزشی درباره اقلام تازه، نگهداری زنجیره سرد و نکات تغذیه‌ای"
        actionHref="/articles"
        actionLabel="همه مقالات"
      />

      <ArticlesCarousel
        articles={articles}
        ariaLabel="کروسل مجله و مقالات مستر اُ"
        slidesPerView={1.5}
      />
    </section>
  );
}
