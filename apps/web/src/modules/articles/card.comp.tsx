import { cn } from "@heroui/styles";

import { formatDate } from "@/shared/lib";
import { CdnImage, IntentLink, type MediaLike } from "@/shared/ui";

type ArticleCard = {
  category: { title: string };
  excerpt: string;
  featuredImage: MediaLike | null;
  id: number | string;
  publishedAt: string | null;
  slug: string;
  title: string;
};

type BlogCardProps = {
  article: ArticleCard;
  /** The editor's pick at the head of the index: as wide as the page, with a line of its text, and the LCP image. */
  featured?: boolean;
  titleAs?: "h2" | "h3";
};

/**
 * An article as a photo with its words on the dark foot of it. The title link covers the whole card, so «مطالعه» is only
 * its sign, not a second link.
 */
export function BlogCard({ article, featured = false, titleAs: Title = "h3" }: BlogCardProps) {
  return (
    <article
      className={cn(
        "group rounded-card bg-ink relative isolate flex h-64 flex-col justify-end overflow-hidden p-3 text-white sm:h-72 lg:h-88",
        featured && "sm:h-80 sm:p-6 lg:h-112",
      )}
    >
      <CdnImage
        alt={article.featuredImage?.alt ?? article.title}
        className="object-cover duration-slow ease-standard transition-transform motion-safe:pointer-fine:group-hover:scale-103"
        containerClassName="absolute inset-0"
        fallbackType="article"
        fill
        media={article.featuredImage}
        preload={featured}
        sizes={featured ? "(max-width: 1279px) 100vw, 1280px" : "(max-width: 1023px) 60vw, 33vw"}
        variant={featured ? "large" : "card"}
      />
      {/* flat-exception: the words stand on the photo, and this keeps white text readable on any of them. */}
      <div aria-hidden="true" className="absolute inset-x-0 bottom-0 h-3/4 bg-linear-to-t from-black/90 via-black/60 to-transparent" />
      <div className="z-10 grid gap-2">
        {featured ? <p className="type-label font-semibold">پیشنهاد سردبیر</p> : null}
        <Title className={cn("line-clamp-3 font-semibold text-balance wrap-anywhere sm:line-clamp-2", featured ? "type-section-title" : "type-label sm:type-body")}>
          <IntentLink
            className="focus-on-accent after:rounded-card focus-visible:after:outline-focus after:absolute after:inset-0 focus-visible:outline-none focus-visible:after:outline-2 focus-visible:after:-outline-offset-4"
            href={`/blogs/${article.slug}`}
            idle="frame"
          >
            {article.title}
          </IntentLink>
        </Title>
        {featured ? <p className="type-body hidden max-w-2xl sm:line-clamp-2">{article.excerpt}</p> : null}
        <p className="type-caption flex flex-wrap items-center gap-x-1.5 text-white">
          <span>{article.category.title}</span>
          {article.publishedAt ? (
            <>
              <span aria-hidden="true">•</span>
              <time dateTime={article.publishedAt}>{formatDate(article.publishedAt)}</time>
            </>
          ) : null}
        </p>
        <span
          aria-hidden="true"
          className={cn(
            "bg-accent text-accent-foreground type-label min-h-control-sm rounded-soft pointer-fine:group-hover:bg-ink duration-fast mt-1 flex items-center justify-center font-semibold transition-colors",
            featured && "sm:w-48",
          )}
        >
          مطالعه
        </span>
      </div>
    </article>
  );
}
