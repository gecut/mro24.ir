"use client";

import { useEffect, useRef } from "react";

const shake: Keyframe[] = [
  { transform: "none" },
  { offset: 0.16, transform: "translateX(-3px) rotate(-8deg) scale(1.08)" },
  { offset: 0.34, transform: "translateX(3px) rotate(8deg) scale(1.08)" },
  { offset: 0.54, transform: "translateX(-2px) rotate(-5deg) scale(1.04)" },
  { offset: 0.76, transform: "translateX(2px) rotate(3deg) scale(1.02)" },
  { transform: "none" },
];
const pop: Keyframe[] = [
  { transform: "scale(1)" },
  { offset: 0.35, transform: "scale(1.3)" },
  { offset: 0.72, transform: "scale(0.93)" },
  { transform: "scale(1)" },
];

/**
 * The cart answers when a piece goes in: its icon shakes and its count pops. Not when the cart of an earlier visit is
 * read, and not for somebody who asked for less motion.
 */
export function useCartBump(count: number) {
  const iconRef = useRef<HTMLSpanElement>(null);
  const countRef = useRef<HTMLSpanElement>(null);
  const previous = useRef(count);

  useEffect(() => {
    const isMore = count > previous.current;

    previous.current = count;
    // A browser without it shows no movement.
    const { userActivation } = navigator as { userActivation?: UserActivation };

    if (!isMore || !userActivation?.hasBeenActive) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    iconRef.current?.animate(shake, { duration: 450, easing: "ease-out" });
    countRef.current?.animate(pop, { duration: 350, easing: "ease-out" });
  }, [count]);

  return { countRef, iconRef };
}
