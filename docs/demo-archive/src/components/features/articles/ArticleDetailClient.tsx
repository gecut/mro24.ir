"use client";

import Image from "next/image";
import { ClockCircleIcon, UserRoundedIcon } from "@solar-icons/react/linear";
import { formatNumber } from "@/lib/format";
import type { Article } from "@/types/article";

interface ArticleDetailClientProps {
  article: Article;
}

export function ArticleDetailClient({ article }: ArticleDetailClientProps) {
  return (
    <article className="space-y-6 rounded-3xl bg-default/60 p-6">
      <div className="flex flex-wrap items-center gap-2 text-xs">
        <span className="rounded-lg bg-primary px-3 py-1 font-bold text-primary-foreground">
          {article.category}
        </span>
        <span className="inline-flex items-center gap-1 rounded-lg bg-background px-3 py-1 font-medium text-muted">
          <ClockCircleIcon size={14} />
          {formatNumber(article.readingMinutes)} دقیقه مطالعه
        </span>
        <span className="rounded-lg bg-background px-3 py-1 text-muted">
          {article.publishedAt}
        </span>
      </div>

      <h1 className="text-2xl font-black leading-snug text-foreground sm:text-3xl">
        {article.title}
      </h1>

      <div className="flex items-center gap-2 text-xs text-muted">
        <span className="flex size-8 items-center justify-center rounded-lg bg-background text-primary">
          <UserRoundedIcon size={16} />
        </span>
        <span className="font-bold text-foreground">{article.author}</span>
      </div>

      <div className="relative aspect-[16/9] max-h-96 w-full overflow-hidden rounded-lg bg-default/30">
        <Image
          src={article.imageUrl}
          alt={article.imageAlt}
          fill
          sizes="(max-width: 768px) 100vw, 80vw"
          className="object-cover"
          priority
        />
      </div>

      <p className="rounded-lg bg-background p-4 text-sm font-bold leading-relaxed text-foreground">
        {article.excerpt}
      </p>

      <div className="space-y-4 text-sm leading-loose text-foreground sm:text-base">
        {article.content.map((paragraph, index) => (
          <p key={index}>{paragraph}</p>
        ))}
      </div>

      {article.tags.length > 0 ? (
        <div className="flex flex-wrap items-center gap-2 pt-2">
          {article.tags.map((tag) => (
            <span
              key={tag}
              className="rounded-lg bg-background px-3 py-1 text-xs font-bold text-muted"
            >
              #{tag}
            </span>
          ))}
        </div>
      ) : null}
    </article>
  );
}
