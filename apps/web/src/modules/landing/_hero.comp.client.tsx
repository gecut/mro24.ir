"use client";

import { AltArrowLeft, AltArrowRight } from "@solar-icons/react-perf/category/arrows/Linear";
import Link from "next/link";

import { BRAND_NAME, formatNumber } from "@/shared/lib";
import { CdnImage } from "@/shared/ui";

import type { LandingData } from "./_data.types";

import { useHeroCarousel } from "./_hero-carousel.hook.client";

type Slide = LandingData["home"]["slides"][number];

const arrowClass =
  "pointer-events-auto flex size-10 cursor-pointer items-center justify-center rounded-full bg-white/85 text-foreground opacity-0 transition-opacity duration-200 hover:bg-white group-hover:opacity-100 focus-visible:opacity-100";

function SlidePicture({ isFirst, slide }: { isFirst: boolean; slide: Slide }) {
  return (
    <CdnImage
      alt={slide.alt}
      className="object-cover object-center select-none"
      containerClassName="absolute inset-0"
      fill
      media={slide.image}
      preload={isFirst}
      sizes="(max-width: 1280px) 100vw, 1280px"
      variant="large"
    />
  );
}

/** The pictures that staff put at the top of the home page. */
export function HeroSection({ slides }: { slides: readonly Slide[] }) {
  const { activeIndex, goTo, isDragging, onKeyDown, trackProps } = useHeroCarousel(slides.length);

  if (slides.length === 0) return null;

  return (
    <section aria-label={`بنرهای معرفی هایپرمارکت ${BRAND_NAME}`} className="mx-auto max-w-7xl px-4 pt-4 sm:px-6">
      <div
        aria-label="بنرهای پیشنهادی فروشگاه"
        aria-roledescription="carousel"
        data-page-frame=""
        className="group relative aspect-[21/10] w-full overflow-hidden rounded-2xl focus-visible:outline-none sm:rounded-3xl"
        onKeyDown={onKeyDown}
        role="region"
        tabIndex={0}
      >
        <div
          {...trackProps}
          className={`flex h-full w-full overflow-x-auto scrollbar-none ${
            isDragging ? "cursor-grabbing snap-none scroll-auto" : "cursor-grab snap-x snap-mandatory scroll-smooth"
          }`}
        >
          {slides.map((slide, index) => (
            <div key={`${slide.image.id}-${index}`} className="relative h-full w-full shrink-0 snap-start">
              {slide.link === null ? <SlidePicture isFirst={index === 0} slide={slide} /> : (
                // A drag with the mouse keeps the link pressed all the way, so it does not shrink.
                <Link className="relative block h-full w-full" data-press="own" href={slide.link}>
                  <SlidePicture isFirst={index === 0} slide={slide} />
                </Link>
              )}
            </div>
          ))}
        </div>

        {slides.length > 1 ? (
          <>
            <div className="pointer-events-none absolute inset-x-3 inset-y-0 z-10 hidden items-center justify-between sm:flex">
              <button aria-label="اسلاید قبلی" className={arrowClass} onClick={() => goTo(activeIndex - 1)} type="button">
                <AltArrowRight size={18} />
              </button>
              <button aria-label="اسلاید بعدی" className={arrowClass} onClick={() => goTo(activeIndex + 1)} type="button">
                <AltArrowLeft size={18} />
              </button>
            </div>

            <div
              aria-label="انتخاب اسلاید"
              className="absolute inset-x-0 bottom-2.5 z-10 flex items-center justify-center gap-1.5 sm:bottom-4"
              role="group"
            >
              {slides.map((slide, index) => (
                <button
                  key={`${slide.image.id}-${index}`}
                  aria-current={index === activeIndex ? "true" : undefined}
                  aria-label={`اسلاید ${formatNumber(index + 1)}`}
                  className={`h-1.5 cursor-pointer rounded-full transition-[width,background-color,scale] duration-160 ease-[cubic-bezier(0.23,1,0.32,1)] sm:h-2 ${
                    index === activeIndex ? "w-5 bg-white sm:w-7" : "w-1.5 bg-white/40 hover:bg-white/75 sm:w-2"
                  }`}
                  onClick={() => goTo(index)}
                  type="button"
                />
              ))}
            </div>
          </>
        ) : null}
      </div>
    </section>
  );
}
