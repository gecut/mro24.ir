import { notFound } from 'next/navigation'
import { Breadcrumb } from '@/components/ui/Breadcrumb'
import { SectionHeading } from '@/components/ui/SectionHeading'
import { ArticlesCarousel } from '@/components/features/articles/ArticlesCarousel'
import { ArticleDetailClient } from '@/components/features/articles/ArticleDetailClient'
import {
  getArticleBySlug,
  getArticles,
  getRelatedArticles,
} from '@/services/article.service'

// خروجی استاتیک: همه مقالات در زمان build ساخته می‌شوند
export const dynamicParams = false

export function generateStaticParams() {
  return getArticles().map((article) => ({
    slug: article.slug,
  }))
}

interface ArticleDetailsPageProps {
  params: Promise<{ slug: string }>
}

export default async function ArticleDetailsPage({
  params,
}: ArticleDetailsPageProps) {
  const { slug } = await params
  const article = getArticleBySlug(slug)

  if (!article) {
    notFound()
  }

  const relatedArticles = getRelatedArticles(article.id, 3)

  return (
    <div className="mx-auto max-w-5xl space-y-10 px-4 pb-8 sm:px-6">
      <Breadcrumb
        items={[
          { label: 'خانه', href: '/' },
          { label: 'مقالات', href: '/articles' },
          { label: article.title },
        ]}
      />

      <ArticleDetailClient article={article} />

      {relatedArticles.length > 0 ? (
        <section className="space-y-5">
          <SectionHeading
            title="سایر مقالات پیشنهادی"
            actionHref="/articles"
            actionLabel="همه مقالات"
          />
          <ArticlesCarousel
            articles={relatedArticles}
            ariaLabel="کروسل سایر مقالات پیشنهادی"
            slidesPerView={1.5}
          />
        </section>
      ) : null}
    </div>
  )
}
