import { ClockCircle } from "@solar-icons/react-perf/category/time/Linear";
import { UserRounded } from "@solar-icons/react-perf/category/users/Linear";
import { notFound } from "next/navigation";

import { getArticle, getArticles } from "@/modules/content/server";
import { formatNumber } from "@/shared/lib";
import { Breadcrumb, CdnImage, CmsRichText, SectionHeading } from "@/shared/ui";

import { articleDate } from "./_date.util";
import { ArticlesCarousel } from "./carousel.comp.client";

const relatedCount = 3;

/** One article on its panel, and three more to read. */
export async function ArticlePage({ slug }: { slug: string }) {
  const article = await getArticle(slug);

  if (!article) notFound();
  // One more than shown, because this article can be one of them.
  const newest = await getArticles({ pageSize: relatedCount + 1 });
  const related = newest.items.filter(({ id }) => id !== article.id).slice(0, relatedCount);

  return (
    <div className="mx-auto max-w-5xl space-y-10 px-4 pb-8 sm:px-6">
      <Breadcrumb items={[{ href: "/", label: "خانه" }, { href: "/blogs", label: "مقالات" }, { label: article.title }]} />

      <article className="space-y-6 rounded-3xl bg-default/60 p-6" data-page-frame="">
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span className="rounded-lg bg-primary px-3 py-1 font-bold text-primary-foreground">{article.category.title}</span>
          <span className="inline-flex items-center gap-1 rounded-lg bg-background px-3 py-1 font-medium text-muted">
            <ClockCircle size={14} />
            {formatNumber(article.readingMinutes)} دقیقه مطالعه
          </span>
          {article.publishedAt ? (
            <time className="rounded-lg bg-background px-3 py-1 text-muted" dateTime={article.publishedAt}>
              {articleDate(article.publishedAt)}
            </time>
          ) : null}
        </div>

        <h1 className="text-2xl font-black leading-snug text-foreground sm:text-3xl">{article.title}</h1>

        {article.author ? (
          <div className="flex items-center gap-2 text-xs text-muted">
            <span className="flex size-8 items-center justify-center rounded-lg bg-background text-primary">
              <UserRounded size={16} />
            </span>
            <span className="font-bold text-foreground">{article.author.displayName}</span>
          </div>
        ) : null}

        <div className="relative aspect-[16/9] max-h-96 w-full overflow-hidden rounded-lg bg-default/30">
          <CdnImage
            alt={article.featuredImage?.alt ?? article.title}
            className="object-cover"
            fallbackType="article"
            fill
            media={article.featuredImage}
            preload
            sizes="(max-width: 768px) 100vw, 80vw"
            variant="large"
          />
        </div>

        <p className="rounded-lg bg-background p-4 text-sm font-bold leading-relaxed text-foreground">{article.excerpt}</p>

        <div className="rich-text text-sm leading-loose text-foreground sm:text-base [&>div>:first-child]:mt-0 [&>div>:last-child]:mb-0">
          <CmsRichText data={article.content} />
        </div>

        {article.hashtags.length > 0 ? (
          <div className="flex flex-wrap items-center gap-2 pt-2">
            {article.hashtags.map((hashtag) => (
              <span key={hashtag} className="rounded-lg bg-background px-3 py-1 text-xs font-bold text-muted">
                #{hashtag}
              </span>
            ))}
          </div>
        ) : null}
      </article>

      {related.length > 0 ? (
        <section className="space-y-5">
          <SectionHeading actionHref="/blogs" actionLabel="همه مقالات" title="سایر مقالات پیشنهادی" />
          <ArticlesCarousel articles={related} label="کروسل سایر مقالات پیشنهادی" />
        </section>
      ) : null}
    </div>
  );
}
