"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { AltArrowLeftIcon, AltArrowRightIcon } from "@solar-icons/react/linear";
import { ArticleCard } from "@/components/features/articles/ArticleCard";
import { formatNumber } from "@/lib/format";
import type { Article } from "@/types/article";

interface ArticlesCarouselProps {
  articles: Article[];
  ariaLabel?: string;
  surfaceClassName?: string;
  slidesPerView?: 1.5 | 2;
}

const SLIDE_COLUMNS = 2;

/**
 * Displays articles in a horizontal snap carousel (either 2-column slides or
 * 1.5 cards per viewport) with touch scroll snapping, previous/next buttons, and slide indicators.
 */
export function ArticlesCarousel({
  articles,
  ariaLabel = "کروسل مقالات",
  surfaceClassName,
  slidesPerView = 2,
}: ArticlesCarouselProps) {
  const trackRef = useRef<HTMLDivElement>(null);
  const [activeSlide, setActiveSlide] = useState(0);
  const [scrollBounds, setScrollBounds] = useState({
    canPrev: false,
    canNext: articles.length > 1,
  });
  const isPeekLayout = slidesPerView === 1.5;

  const slides = useMemo(() => {
    if (isPeekLayout) {
      return articles.map((article) => [article]);
    }

    const groups: Article[][] = [];
    for (let index = 0; index < articles.length; index += SLIDE_COLUMNS) {
      groups.push(articles.slice(index, index + SLIDE_COLUMNS));
    }
    return groups;
  }, [articles, isPeekLayout]);

  const safeSlide = Math.min(activeSlide, Math.max(0, slides.length - 1));

  useEffect(() => {
    const track = trackRef.current;
    if (!track || slides.length <= 1) return;

    const syncScrollState = () => {
      const slideNodes = Array.from(track.children).filter(
        (node): node is HTMLElement => node instanceof HTMLElement,
      );
      if (slideNodes.length === 0) return;

      const computed = getComputedStyle(track);
      const isRtl = computed.direction === "rtl";
      const paddingLeft = Number.parseFloat(computed.paddingLeft) || 0;
      const paddingRight = Number.parseFloat(computed.paddingRight) || 0;
      const trackRect = track.getBoundingClientRect();
      const visibleLeft = trackRect.left + paddingLeft;
      const visibleRight = trackRect.right - paddingRight;
      const firstRect = slideNodes[0].getBoundingClientRect();
      const lastRect =
        slideNodes[slideNodes.length - 1].getBoundingClientRect();

      const canPrev = isRtl
        ? firstRect.right > visibleRight + 2
        : firstRect.left < visibleLeft - 2;
      const canNext = isRtl
        ? lastRect.left < visibleLeft - 2
        : lastRect.right > visibleRight + 2;

      let closestIndex = 0;
      let minDistance = Number.POSITIVE_INFINITY;
      for (let i = 0; i < slideNodes.length; i += 1) {
        const rect = slideNodes[i].getBoundingClientRect();
        const distance = isRtl
          ? Math.abs(rect.right - visibleRight)
          : Math.abs(rect.left - visibleLeft);
        if (distance < minDistance) {
          minDistance = distance;
          closestIndex = i;
        }
      }

      setActiveSlide(closestIndex);
      setScrollBounds((prev) =>
        prev.canPrev === canPrev && prev.canNext === canNext
          ? prev
          : { canPrev, canNext },
      );
    };

    syncScrollState();
    track.addEventListener("scroll", syncScrollState, { passive: true });
    window.addEventListener("resize", syncScrollState);

    return () => {
      track.removeEventListener("scroll", syncScrollState);
      window.removeEventListener("resize", syncScrollState);
    };
  }, [slides]);

  if (articles.length === 0) return null;

  const goToSlide = (targetIndex: number) => {
    const bounded = Math.max(0, Math.min(targetIndex, slides.length - 1));
    setActiveSlide(bounded);

    const track = trackRef.current;
    const slideEl = track?.children[bounded];
    if (!track || !(slideEl instanceof HTMLElement)) return;

    const computed = getComputedStyle(track);
    const isRtl = computed.direction === "rtl";
    const paddingLeft = Number.parseFloat(computed.paddingLeft) || 0;
    const paddingRight = Number.parseFloat(computed.paddingRight) || 0;
    const trackRect = track.getBoundingClientRect();
    const slideRect = slideEl.getBoundingClientRect();
    const delta = isRtl
      ? slideRect.right - (trackRect.right - paddingRight)
      : slideRect.left - (trackRect.left + paddingLeft);

    track.scrollTo({
      left: track.scrollLeft + delta,
      behavior: "smooth",
    });
  };

  return (
    <div
      role="region"
      aria-roledescription="carousel"
      aria-label={ariaLabel}
      className="space-y-4"
    >
      <div
        ref={trackRef}
        className={`flex snap-x snap-mandatory overflow-x-auto scrollbar-none scroll-smooth ${
          isPeekLayout ? "gap-3 sm:gap-4" : ""
        }`}
      >
        {slides.map((group, slideIndex) => (
          <div
            key={group.map((item) => item.id).join("-")}
            aria-label={`صفحه ${formatNumber(slideIndex + 1)} از ${formatNumber(slides.length)}`}
            className={
              isPeekLayout
                ? "w-[calc((100%-0.75rem)/1.5)] shrink-0 snap-start sm:w-[calc((100%-1rem)/1.5)] md:w-[calc((100%-2rem)/2.25)] lg:w-[calc((100%-2rem)/3)]"
                : "grid w-full shrink-0 snap-start grid-cols-2 gap-3 sm:gap-4"
            }
          >
            {group.map((article) => (
              <ArticleCard
                key={article.id}
                article={article}
                variant="card"
                surfaceClassName={surfaceClassName}
              />
            ))}
          </div>
        ))}
      </div>

      {slides.length > 1 && (scrollBounds.canPrev || scrollBounds.canNext) ? (
        <div className="flex items-center justify-center gap-3">
          <button
            type="button"
            onClick={() => goToSlide(safeSlide - 1)}
            disabled={!scrollBounds.canPrev}
            aria-label="اسلاید قبلی مقالات"
            className="flex size-10 cursor-pointer items-center justify-center rounded-lg bg-default/60 text-foreground transition-colors hover:bg-primary hover:text-primary-foreground disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:bg-default/60 disabled:hover:text-foreground sm:size-11"
          >
            <AltArrowRightIcon size={18} />
          </button>

          <div
            className="flex items-center justify-center gap-1.5"
            aria-label="انتخاب صفحه مقالات"
          >
            {slides.map((pair, index) => {
              const isActive = index === safeSlide;
              return (
                <button
                  key={pair.map((item) => item.id).join("-")}
                  type="button"
                  onClick={() => goToSlide(index)}
                  aria-label={`اسلاید ${formatNumber(index + 1)}`}
                  aria-current={isActive ? "true" : undefined}
                  className={`h-2 cursor-pointer rounded-full transition-all duration-300 ${
                    isActive
                      ? "w-7 bg-primary"
                      : "w-2 bg-primary/25 hover:bg-primary/50"
                  }`}
                />
              );
            })}
          </div>

          <button
            type="button"
            onClick={() => goToSlide(safeSlide + 1)}
            disabled={!scrollBounds.canNext}
            aria-label="اسلاید بعدی مقالات"
            className="flex size-10 cursor-pointer items-center justify-center rounded-lg bg-default/60 text-foreground transition-colors hover:bg-primary hover:text-primary-foreground disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:bg-default/60 disabled:hover:text-foreground sm:size-11"
          >
            <AltArrowLeftIcon size={18} />
          </button>
        </div>
      ) : null}
    </div>
  );
}
