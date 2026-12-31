"use client";

import { useEffect, useRef, useState } from "react";

/** How long a slide stays before the next one comes by itself. */
const slideTimeMs = 6_000;

/** A finger that moves less than this only pressed the slide. */
const swipeDistance = 45;

/**
 * The slides of the hero. They follow each other until the visitor takes over: any choice, the pause button, or the wish
 * for less motion stops that for good. `hold` waits while the pointer or the focus is on the slider.
 */
export function useLandingHeroSlider(count: number) {
  const [index, setIndex] = useState(0);
  const [isPlaying, setPlaying] = useState(true);
  const [isHeld, setHeld] = useState(false);
  const swipeStart = useRef<null | number>(null);
  // Staff may take slides away while the preview is open.
  const current = count === 0 ? 0 : Math.min(index, count - 1);

  useEffect(() => {
    if (!isPlaying || isHeld || count < 2 || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const timer = setTimeout(() => setIndex((current + 1) % count), slideTimeMs);

    return () => clearTimeout(timer);
  }, [count, current, isHeld, isPlaying]);

  function goTo(next: number) {
    setPlaying(false);
    setIndex((next + count) % count);
  }

  return {
    current,
    /** The finger left the slider at `x`. The page reads from right to left, so a move to the right brings the next slide. */
    endSwipe(x: number) {
      const distance = swipeStart.current === null ? 0 : x - swipeStart.current;

      swipeStart.current = null;
      if (count > 1 && Math.abs(distance) >= swipeDistance) goTo(distance > 0 ? current + 1 : current - 1);
    },
    goTo,
    hold: (held: boolean) => setHeld(held),
    /** One slide needs no controls. */
    isAlone: count < 2,
    isPlaying,
    next: () => goTo(current + 1),
    previous: () => goTo(current - 1),
    startSwipe(x: number) {
      swipeStart.current = x;
    },
    togglePlaying: () => setPlaying((playing) => !playing),
  };
}
