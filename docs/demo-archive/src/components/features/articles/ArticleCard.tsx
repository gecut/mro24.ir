"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Button, Card } from "@heroui/react";
import { AltArrowLeftIcon, ClockCircleIcon } from "@solar-icons/react/linear";
import { formatNumber } from "@/lib/format";
import type { Article, ArticleDisplayVariant } from "@/types/article";

interface ArticleCardProps {
  article: Article;
  variant?: ArticleDisplayVariant;
  surfaceClassName?: string;
}

/**
 * Displays an editorial article either as a HeroUI overlay showcase card or a horizontal list row.
 */
export function ArticleCard({
  article,
  variant = "card",
  surfaceClassName,
}: ArticleCardProps) {
  const router = useRouter();
  const isList = variant === "list";
  const articleHref = `/articles/${article.slug}`;

  if (isList) {
    return (
      <article
        className={`flex flex-col gap-4 rounded-2xl p-4 sm:flex-row sm:items-center sm:justify-between ${
          surfaceClassName ?? "bg-default/60"
        }`}
      >
        <div className="flex flex-1 flex-col gap-4 sm:flex-row sm:items-center">
          <Link
            href={articleHref}
            className="relative block aspect-[16/10] w-full shrink-0 overflow-hidden rounded-[8px] bg-default/30 sm:w-48"
          >
            <Image
              src={article.imageUrl}
              alt={article.imageAlt}
              fill
              sizes="(max-width: 640px) 100vw, 192px"
              className="object-contain p-3"
            />
          </Link>

          <div className="min-w-0 flex-1 space-y-2">
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="rounded-[8px] bg-primary px-2.5 py-0.5 font-bold text-primary-foreground">
                {article.category}
              </span>
              <span className="inline-flex items-center gap-1 font-medium text-muted">
                <ClockCircleIcon size={13} />
                {formatNumber(article.readingMinutes)} دقیقه مطالعه
              </span>
              <span className="text-muted">• {article.publishedAt}</span>
            </div>

            <Link
              href={articleHref}
              className="line-clamp-2 block text-sm font-extrabold leading-snug text-foreground transition-colors hover:text-primary sm:text-base"
            >
              {article.title}
            </Link>

            <p className="line-clamp-2 text-xs leading-relaxed text-muted">
              {article.excerpt}
            </p>
          </div>
        </div>

        <div className="flex shrink-0 items-center justify-end gap-2">
          <Link
            href={articleHref}
            className="inline-flex min-h-10 items-center gap-1.5 rounded-[8px] bg-primary px-4 py-2 text-xs font-bold text-primary-foreground transition-colors hover:bg-primary/90"
          >
            <span>مطالعه مقاله</span>
            <AltArrowLeftIcon size={14} />
          </Link>
        </div>
      </article>
    );
  }

  return (
    <Card
      className={`@container relative h-[250px] overflow-hidden rounded-2xl p-3 sm:h-[300px] md:h-[330px] lg:h-[350px] ${
        surfaceClassName ?? ""
      }`}
    >
      <Link
        href={articleHref}
        aria-label={`مطالعه مقاله ${article.title}`}
        className="absolute inset-0 z-0 block overflow-hidden rounded-2xl"
      >
        <Image
          src={article.imageUrl}
          alt={article.imageAlt}
          fill
          sizes="(max-width: 640px) 70vw, (max-width: 1024px) 46vw, 33vw"
          className="object-cover transition-transform duration-300 hover:scale-[1.03]"
        />
      </Link>

      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 z-[1] h-3/4 bg-gradient-to-t from-black/90 via-black/60 to-transparent"
      />

      <Card.Footer className="z-10 mt-auto flex flex-col items-stretch gap-2.5 sm:gap-3">
        <div className="min-w-0">
          <Link
            href={articleHref}
            className="line-clamp-2 block text-xs font-bold leading-snug text-white transition-colors hover:text-white/85 sm:text-base @[240px]:text-base @[320px]:text-lg"
          >
            {article.title}
          </Link>
          <div className="mt-1 flex flex-wrap items-center gap-1 text-[10px] font-medium text-white/75 sm:gap-1.5 sm:text-xs @[220px]:text-xs @[320px]:text-sm">
            <span>{formatNumber(article.readingMinutes)} دقیقه مطالعه</span>
            <span>•</span>
            <span>{article.publishedAt}</span>
          </div>
        </div>
        <Button
          fullWidth
          className="w-full rounded-lg bg-primary font-bold text-primary-foreground hover:bg-primary/90"
          size="sm"
          variant="primary"
          onPress={() => router.push(articleHref)}
        >
          مطالعه
        </Button>
      </Card.Footer>
    </Card>
  );
}
