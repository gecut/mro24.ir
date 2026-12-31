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

type Slider = ReturnType<typeof useLandingHeroSlider>;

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

/** The arrows at both edges, for a pointer and the keyboard: they show when either is on the slider. */
function SlideArrows({ slider }: { slider: Slider }) {
  const className =
    "size-control-sm min-w-control-sm pointer-events-auto rounded-full bg-white/85 text-ink pointer-fine:hover:bg-white opacity-0 transition-opacity group-hover/slider:opacity-100 focus-visible:opacity-100";

  return (
    <div className="pointer-events-none absolute inset-x-3 inset-y-0 z-10 hidden items-center justify-between sm:flex">
      <Button aria-label="اسلاید قبلی" className={className} isIconOnly onPress={slider.previous} variant="ghost">
        <AltArrowRight className="size-5" />
      </Button>
      <Button aria-label="اسلاید بعدی" className={className} isIconOnly onPress={slider.next} variant="ghost">
        <AltArrowLeft className="size-5" />
      </Button>
    </div>
  );
}

/** One dot for each slide and the button that stops them, on the foot of the picture. */
function SlideDots({ count, slider }: { count: number; slider: Slider }) {
  return (
    <div aria-label="انتخاب اسلاید" className="absolute inset-x-0 bottom-0 z-10 flex items-center justify-center sm:bottom-2" role="group">
      {Array.from({ length: count }, (_, index) => (
        <Button
          key={index}
          aria-current={index === slider.current ? "true" : undefined}
          aria-label={`اسلاید ${formatNumber(index + 1)} از ${formatNumber(count)}`}
          className="group/dot grid h-8 min-h-8 w-auto min-w-6 place-items-center rounded-full bg-transparent px-1"
          isIconOnly
          onPress={() => slider.goTo(index)}
          variant="ghost"
        >
          <span className="duration-base h-2 w-2 rounded-full bg-white/50 transition-[width,background-color] group-aria-[current=true]/dot:w-6 group-aria-[current=true]/dot:bg-white" />
        </Button>
      ))}
      <Button
        aria-label={slider.isPlaying ? "توقف اسلایدها" : "پخش اسلایدها"}
        className="size-8 min-w-8 rounded-full text-white pointer-fine:hover:bg-black/40"
        isIconOnly
        onPress={slider.togglePlaying}
        variant="ghost"
      >
        {slider.isPlaying ? <Pause className="size-4" /> : <Play className="size-4" />}
      </Button>
    </div>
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
      <div
        className="group/slider rounded-surface bg-surface-secondary focus-on-accent relative isolate aspect-[21/10] touch-pan-y overflow-hidden"
        onTouchEnd={(event) => slider.endSwipe(event.changedTouches[0]?.clientX ?? 0)}
        onTouchStart={(event) => slider.startSwipe(event.touches[0]?.clientX ?? 0)}
      >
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
        {slider.isAlone ? null : (
          <>
            <SlideArrows slider={slider} />
            <SlideDots count={slides.length} slider={slider} />
          </>
        )}
      </div>
    </section>
  );
}
