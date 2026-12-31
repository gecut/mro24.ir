"use client";

import { type RefObject, useEffect, useRef, useState } from "react";

/** The edges of the track without its padding, and where the reading starts. */
function visibleArea(track: HTMLElement) {
  const style = getComputedStyle(track);
  const box = track.getBoundingClientRect();

  return {
    isRtl: style.direction === "rtl",
    left: box.left + (Number.parseFloat(style.paddingLeft) || 0),
    right: box.right - (Number.parseFloat(style.paddingRight) || 0),
  };
}

function slidesOf(track: HTMLElement): HTMLElement[] {
  return [...track.children].filter((node): node is HTMLElement => node instanceof HTMLElement);
}

/** Follows a row that the visitor scrolls: the slide at its start, whether there is more on each side, and the way to a slide. */
export function useCarouselScroll(count: number): {
  activeSlide: number;
  canGoNext: boolean;
  canGoPrevious: boolean;
  goTo: (slide: number) => void;
  trackRef: RefObject<HTMLDivElement | null>;
} {
  const trackRef = useRef<HTMLDivElement>(null);
  const [activeSlide, setActiveSlide] = useState(0);
  const [bounds, setBounds] = useState({ canGoNext: count > 1, canGoPrevious: false });

  useEffect(() => {
    const track = trackRef.current;

    if (!track || count <= 1) return;
    const sync = () => {
      const slides = slidesOf(track);
      const first = slides[0]?.getBoundingClientRect();
      const last = slides.at(-1)?.getBoundingClientRect();

      if (!first || !last) return;
      const { isRtl, left, right } = visibleArea(track);
      const canGoPrevious = isRtl ? first.right > right + 2 : first.left < left - 2;
      const canGoNext = isRtl ? last.left < left - 2 : last.right > right + 2;
      const distances = slides.map((slide) => {
        const box = slide.getBoundingClientRect();

        return isRtl ? Math.abs(box.right - right) : Math.abs(box.left - left);
      });

      setActiveSlide(distances.indexOf(Math.min(...distances)));
      setBounds((current) => (
        current.canGoNext === canGoNext && current.canGoPrevious === canGoPrevious ? current : { canGoNext, canGoPrevious }
      ));
    };

    sync();
    track.addEventListener("scroll", sync, { passive: true });
    window.addEventListener("resize", sync);

    return () => {
      track.removeEventListener("scroll", sync);
      window.removeEventListener("resize", sync);
    };
  }, [count]);

  function goTo(slide: number) {
    const track = trackRef.current;
    const wanted = Math.max(0, Math.min(slide, count - 1));
    const element = track && slidesOf(track)[wanted];

    setActiveSlide(wanted);
    if (!element) return;
    const { isRtl, left, right } = visibleArea(track);
    const box = element.getBoundingClientRect();

    track.scrollTo({ behavior: "smooth", left: track.scrollLeft + (isRtl ? box.right - right : box.left - left) });
  }

  return { activeSlide, ...bounds, goTo, trackRef };
}
