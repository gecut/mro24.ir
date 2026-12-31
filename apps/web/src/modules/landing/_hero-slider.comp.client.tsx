"use client";

import { Button } from "@heroui/react";
import { cn } from "@heroui/styles";
import { AltArrowLeft, AltArrowRight } from "@solar-icons/react-perf/category/arrows/Linear";
import { Pause, Play } from "@solar-icons/react-perf/category/video/Linear";
import Link from "next/link";

import { formatNumber } from "@/shared/lib";
import { CdnImage } from "@/shared/ui";

import type { LandingData } from "./_data.types";

import { useLandingHeroSlider } from "./hero-slider.feature.client";

type HeroSlide = LandingData["home"]["slides"][number];

export type HeroSliderProps = { slides: HeroSlide[] };

function SlidePicture({ isFirst, slide }: { isFirst: boolean; slide: HeroSlide }) {
  return (
    <CdnImage
      alt={slide.alt}
      className="object-cover"
      containerClassName="absolute inset-0"
      fill
      media={slide.image}
      preload={isFirst}
      sizes="(max-width: 1279px) 100vw, 1280px"
      variant="large"
    />
  );
}

/** The pictures that staff put at the top of the home page. All stand in the page, so the first one needs no script. */
export function HeroSlider({ slides }: HeroSliderProps) {
  const slider = useLandingHeroSlider(slides.length);

  return (
    <section
      aria-label="پیشنهادهای فروشگاه"
      aria-roledescription="اسلایدر"
      className="site-container pt-header-clear"
      onBlur={() => slider.hold(false)}
      onFocus={() => slider.hold(true)}
      onMouseEnter={() => slider.hold(true)}
      onMouseLeave={() => slider.hold(false)}
    >
      <h1 className="sr-only">هرچه لازم داری، با قیمت روشن و موجودی واقعی.</h1>
      <div className="rounded-surface bg-surface-secondary relative aspect-[21/10] overflow-hidden">
        {slides.map((slide, index) => {
          const isCurrent = index === slider.current;
          const className = cn("absolute inset-0 transition-opacity duration-500 motion-reduce:transition-none", !isCurrent && "pointer-events-none opacity-0");

          return slide.link === null ? (
            <div key={`${slide.image.id}-${index}`} aria-hidden={!isCurrent} className={className}>
              <SlidePicture isFirst={index === 0} slide={slide} />
            </div>
          ) : (
            <Link key={`${slide.image.id}-${index}`} aria-hidden={!isCurrent} className={className} href={slide.link} tabIndex={isCurrent ? undefined : -1}>
              <SlidePicture isFirst={index === 0} slide={slide} />
            </Link>
          );
        })}
      </div>
      {slider.isAlone ? null : (
        <div className="mt-3 flex items-center justify-center gap-2">
          <Button aria-label="اسلاید قبلی" isIconOnly onPress={slider.previous} variant="ghost">
            <AltArrowRight className="size-5" />
          </Button>
          <span className="type-caption tabular-nums">
            {formatNumber(slider.current + 1)} از {formatNumber(slides.length)}
          </span>
          <Button aria-label="اسلاید بعدی" isIconOnly onPress={slider.next} variant="ghost">
            <AltArrowLeft className="size-5" />
          </Button>
          <Button aria-label={slider.isPlaying ? "توقف اسلایدها" : "پخش اسلایدها"} isIconOnly onPress={slider.togglePlaying} variant="ghost">
            {slider.isPlaying ? <Pause className="size-5" /> : <Play className="size-5" />}
          </Button>
        </div>
      )}
    </section>
  );
}
