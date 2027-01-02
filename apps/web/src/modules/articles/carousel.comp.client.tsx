"use client";

import { AltArrowLeft, AltArrowRight } from "@solar-icons/react-perf/category/arrows/Linear";

import { formatNumber } from "@/shared/lib";

import type { ArticleCardData } from "./_article.types";

import { useCarouselScroll } from "./_carousel-scroll.hook.client";
import { ArticleCard } from "./card.comp";

export type ArticlesCarouselProps = {
  articles: readonly ArticleCardData[];
  /** The accessible name of the row. */
  label: string;
};

const arrowClassName =
  "flex size-10 cursor-pointer items-center justify-center rounded-lg bg-default/60 text-foreground transition-colors hover:bg-primary hover:text-primary-foreground disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:bg-default/60 disabled:hover:text-foreground sm:size-11";

/** Articles in a row that scrolls by touch, by its arrows and by its dots: one and a half card on a phone, three on a wide screen. */
export function ArticlesCarousel({ articles, label }: ArticlesCarouselProps) {
  const { activeSlide, canGoNext, canGoPrevious, goTo, trackRef } = useCarouselScroll(articles.length);
  const current = Math.min(activeSlide, Math.max(0, articles.length - 1));

  if (articles.length === 0) return null;

  return (
    <div aria-label={label} aria-roledescription="carousel" className="space-y-4" role="region">
      <div ref={trackRef} className="flex snap-x snap-mandatory gap-3 overflow-x-auto scroll-smooth scrollbar-none sm:gap-4">
        {articles.map((article, index) => (
          <div
            key={article.id}
            aria-label={`صفحه ${formatNumber(index + 1)} از ${formatNumber(articles.length)}`}
            className="w-[calc((100%-0.75rem)/1.5)] shrink-0 snap-start sm:w-[calc((100%-1rem)/1.5)] md:w-[calc((100%-2rem)/2.25)] lg:w-[calc((100%-2rem)/3)]"
            role="group"
          >
            <ArticleCard article={article} />
          </div>
        ))}
      </div>

      {articles.length > 1 && (canGoPrevious || canGoNext) ? (
        <div className="flex items-center justify-center gap-3">
          <button
            aria-label="اسلاید قبلی مقالات"
            className={arrowClassName}
            disabled={!canGoPrevious}
            onClick={() => goTo(current - 1)}
            type="button"
          >
            <AltArrowRight size={18} />
          </button>

          <div aria-label="انتخاب صفحه مقالات" className="flex items-center justify-center gap-1.5" role="group">
            {articles.map((article, index) => (
              <button
                key={article.id}
                aria-current={index === current ? "true" : undefined}
                aria-label={`اسلاید ${formatNumber(index + 1)}`}
                className={`h-2 cursor-pointer rounded-full transition-[width,background-color,scale] duration-160 ease-[cubic-bezier(0.23,1,0.32,1)] ${
                  index === current ? "w-7 bg-primary" : "w-2 bg-primary/25 hover:bg-primary/50"
                }`}
                onClick={() => goTo(index)}
                type="button"
              />
            ))}
          </div>

          <button
            aria-label="اسلاید بعدی مقالات"
            className={arrowClassName}
            disabled={!canGoNext}
            onClick={() => goTo(current + 1)}
            type="button"
          >
            <AltArrowLeft size={18} />
          </button>
        </div>
      ) : null}
    </div>
  );
}
