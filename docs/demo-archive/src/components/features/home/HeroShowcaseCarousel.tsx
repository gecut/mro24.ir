"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { AltArrowLeftIcon, AltArrowRightIcon } from "@solar-icons/react/linear";

export interface HeroShowcaseSlide {
  id: string;
  src: string;
  /** تصویر اختصاصی موبایل (اختیاری) */
  mobileSrc?: string;
  alt: string;
  href?: string;
}

interface HeroShowcaseCarouselProps {
  slides: HeroShowcaseSlide[];
}

export function HeroShowcaseCarousel({ slides }: HeroShowcaseCarouselProps) {
  const trackRef = useRef<HTMLDivElement>(null);
  const [activeIndex, setActiveIndex] = useState(0);
  const [isDragging, setIsDragging] = useState(false);

  const dragStateRef = useRef({
    active: false,
    startX: 0,
    startScrollLeft: 0,
    deltaX: 0,
    didDrag: false,
  });

  useEffect(() => {
    const track = trackRef.current;
    if (!track || slides.length <= 1) return;

    const slideNodes = Array.from(track.children);
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          const index = slideNodes.indexOf(entry.target);
          if (index !== -1) {
            setActiveIndex(index);
          }
        }
      },
      { root: track, threshold: 0.6 },
    );

    for (const node of slideNodes) {
      observer.observe(node);
    }

    return () => observer.disconnect();
  }, [slides]);

  if (slides.length === 0) return null;

  const goToSlide = (targetIndex: number) => {
    const nextIndex = (targetIndex + slides.length) % slides.length;
    setActiveIndex(nextIndex);

    const track = trackRef.current;
    const slideEl = track?.children[nextIndex];
    if (!track || !(slideEl instanceof HTMLElement)) return;

    const delta =
      slideEl.getBoundingClientRect().left - track.getBoundingClientRect().left;
    track.scrollTo({
      left: track.scrollLeft + delta,
      behavior: "smooth",
    });
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType !== "mouse" || e.button !== 0 || slides.length <= 1) {
      return;
    }
    const track = trackRef.current;
    if (!track) return;

    dragStateRef.current = {
      active: true,
      startX: e.clientX,
      startScrollLeft: track.scrollLeft,
      deltaX: 0,
      didDrag: false,
    };
    setIsDragging(true);
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const drag = dragStateRef.current;
    const track = trackRef.current;
    if (!drag.active || !track) return;

    const deltaX = e.clientX - drag.startX;
    drag.deltaX = deltaX;
    if (Math.abs(deltaX) > 6) {
      drag.didDrag = true;
    }
    track.scrollLeft = drag.startScrollLeft - deltaX;
  };

  const finishDrag = () => {
    const drag = dragStateRef.current;
    if (!drag.active) return;

    const { deltaX, didDrag } = drag;
    drag.active = false;
    setIsDragging(false);

    if (!didDrag) return;

    const track = trackRef.current;
    const isRtl = track ? getComputedStyle(track).direction === "rtl" : true;
    const threshold = 45;

    if (Math.abs(deltaX) > threshold) {
      const movedNext = isRtl ? deltaX > 0 : deltaX < 0;
      const target = movedNext ? activeIndex + 1 : activeIndex - 1;
      const clamped = Math.max(0, Math.min(slides.length - 1, target));
      goToSlide(clamped);
    } else {
      goToSlide(activeIndex);
    }
  };

  const handleClickCapture = (e: React.MouseEvent<HTMLDivElement>) => {
    if (dragStateRef.current.didDrag) {
      e.preventDefault();
      e.stopPropagation();
      dragStateRef.current.didDrag = false;
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (slides.length <= 1) return;
    if (e.key === "ArrowLeft") {
      e.preventDefault();
      goToSlide(activeIndex + 1);
    } else if (e.key === "ArrowRight") {
      e.preventDefault();
      goToSlide(activeIndex - 1);
    }
  };

  return (
    <div
      tabIndex={0}
      onKeyDown={handleKeyDown}
      className="group relative aspect-[21/10] w-full overflow-hidden rounded-2xl focus-visible:outline-none sm:rounded-3xl"
      role="region"
      aria-roledescription="carousel"
      aria-label="بنرهای پیشنهادی فروشگاه"
    >
      <div
        ref={trackRef}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={finishDrag}
        onPointerCancel={finishDrag}
        onClickCapture={handleClickCapture}
        className={`flex h-full w-full overflow-x-auto scrollbar-none ${
          isDragging
            ? "cursor-grabbing snap-none scroll-auto"
            : "cursor-grab snap-x snap-mandatory scroll-smooth"
        }`}
      >
        {slides.map((slide, index) => {
          const imageEl = slide.mobileSrc ? (
            <>
              <Image
                src={slide.mobileSrc}
                alt={slide.alt}
                fill
                draggable={false}
                sizes="100vw"
                className="object-cover object-center select-none sm:hidden"
                priority={index === 0}
              />
              <Image
                src={slide.src}
                alt={slide.alt}
                fill
                draggable={false}
                sizes="(max-width: 1280px) 100vw, 1280px"
                className="hidden object-cover object-center select-none sm:block"
                priority={index === 0}
              />
            </>
          ) : (
            <Image
              src={slide.src}
              alt={slide.alt}
              fill
              draggable={false}
              sizes="(max-width: 1280px) 100vw, 1280px"
              className="object-cover object-center select-none"
              priority={index === 0}
            />
          );

          return (
            <div
              key={slide.id}
              className="relative h-full w-full shrink-0 snap-start"
            >
              {slide.href ? (
                <Link href={slide.href} className="relative block h-full w-full">
                  {imageEl}
                </Link>
              ) : (
                imageEl
              )}
            </div>
          );
        })}
      </div>

      {slides.length > 1 ? (
        <>
          <div className="pointer-events-none absolute inset-x-3 inset-y-0 z-10 hidden items-center justify-between sm:flex">
            <button
              type="button"
              onClick={() => goToSlide(activeIndex - 1)}
              aria-label="اسلاید قبلی"
              className="pointer-events-auto flex size-10 cursor-pointer items-center justify-center rounded-full bg-white/85 text-foreground opacity-0 transition-opacity duration-200 hover:bg-white group-hover:opacity-100 focus-visible:opacity-100"
            >
              <AltArrowRightIcon size={18} />
            </button>
            <button
              type="button"
              onClick={() => goToSlide(activeIndex + 1)}
              aria-label="اسلاید بعدی"
              className="pointer-events-auto flex size-10 cursor-pointer items-center justify-center rounded-full bg-white/85 text-foreground opacity-0 transition-opacity duration-200 hover:bg-white group-hover:opacity-100 focus-visible:opacity-100"
            >
              <AltArrowLeftIcon size={18} />
            </button>
          </div>

          <div
            className="absolute inset-x-0 bottom-2.5 z-10 flex items-center justify-center gap-1.5 sm:bottom-4"
            aria-label="انتخاب اسلاید"
          >
            {slides.map((slide, index) => {
              const isActive = index === activeIndex;
              return (
                <button
                  key={slide.id}
                  type="button"
                  aria-label={`اسلاید ${index + 1}`}
                  aria-current={isActive ? "true" : undefined}
                  onClick={() => goToSlide(index)}
                  className={`h-1.5 cursor-pointer rounded-full transition-all duration-300 sm:h-2 ${
                    isActive
                      ? "w-5 bg-white sm:w-7"
                      : "w-1.5 bg-white/40 hover:bg-white/75 sm:w-2"
                  }`}
                />
              );
            })}
          </div>
        </>
      ) : null}
    </div>
  );
}
