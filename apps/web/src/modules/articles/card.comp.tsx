import { Card } from "@heroui/react";
import { buttonVariants } from "@heroui/styles";
import Link from "next/link";

import { formatNumber } from "@/shared/lib";
import { CdnImage } from "@/shared/ui";

import type { ArticleCardData } from "./_article.types";

import { articleDate } from "./_date.util";

/** An article as its photo with the words on the dark foot of it. */
export function ArticleCard({ article }: { article: ArticleCardData }) {
  const href = `/blogs/${article.slug}`;

  return (
    <Card className="@container relative h-[250px] overflow-hidden rounded-2xl p-3 sm:h-[300px] md:h-[330px] lg:h-[350px]">
      <Link
        aria-label={`مطالعه مقاله ${article.title}`}
        className="absolute inset-0 z-0 block overflow-hidden rounded-2xl"
        href={href}
      >
        <CdnImage
          alt={article.featuredImage?.alt ?? article.title}
          className="object-cover transition-transform duration-300 hover:scale-[1.03]"
          fallbackType="article"
          fill
          media={article.featuredImage}
          sizes="(max-width: 640px) 70vw, (max-width: 1024px) 46vw, 33vw"
        />
      </Link>

      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 z-[1] h-3/4 bg-gradient-to-t from-black/90 via-black/60 to-transparent"
      />

      <Card.Footer className="z-10 mt-auto flex flex-col items-stretch gap-2.5 sm:gap-3">
        <div className="min-w-0">
          <Link
            className="line-clamp-2 block text-xs font-bold leading-snug text-white transition-colors hover:text-white/85 sm:text-base @[240px]:text-base @[320px]:text-lg"
            data-press="text"
            href={href}
          >
            {article.title}
          </Link>
          <div className="mt-1 flex flex-wrap items-center gap-1 text-[10px] font-medium text-white/75 sm:gap-1.5 sm:text-xs @[220px]:text-xs @[320px]:text-sm">
            <span>{formatNumber(article.readingMinutes)} دقیقه مطالعه</span>
            {article.publishedAt ? (
              <>
                <span>•</span>
                <time dateTime={article.publishedAt}>{articleDate(article.publishedAt)}</time>
              </>
            ) : null}
          </div>
        </div>
        <Link
          className={buttonVariants({
            className: "w-full rounded-lg bg-primary font-bold text-primary-foreground hover:bg-primary/90",
            fullWidth: true,
            size: "sm",
            variant: "primary",
          })}
          href={href}
        >
          مطالعه
        </Link>
      </Card.Footer>
    </Card>
  );
}
