"use client";

import { useEffect, useRef } from "react";

const shake: Keyframe[] = [
  { transform: "translateX(0) rotate(0deg) scale(1)" },
  { offset: 0.16, transform: "translateX(-3px) rotate(-8deg) scale(1.08)" },
  { offset: 0.34, transform: "translateX(3px) rotate(8deg) scale(1.08)" },
  { offset: 0.54, transform: "translateX(-2.5px) rotate(-5deg) scale(1.04)" },
  { offset: 0.74, transform: "translateX(2px) rotate(4deg) scale(1.02)" },
  { offset: 0.88, transform: "translateX(-1px) rotate(-2deg) scale(1)" },
  { transform: "translateX(0) rotate(0deg) scale(1)" },
];
const pop: Keyframe[] = [
  { transform: "scale(1)" },
  { offset: 0.35, transform: "scale(1.32)" },
  { offset: 0.72, transform: "scale(0.92)" },
  { transform: "scale(1)" },
];

/**
 * The cart answers when a piece goes in: its icon shakes and its count pops. Not when the cart of an earlier visit is
 * read, and not for somebody who asked for less motion.
 */
export function useCartBump<Icon extends HTMLElement>(count: number) {
  const iconRef = useRef<Icon>(null);
  const countRef = useRef<HTMLSpanElement>(null);
  const previous = useRef(count);

  useEffect(() => {
    const isMore = count > previous.current;

    previous.current = count;
    // A browser without it shows no movement.
    const { userActivation } = navigator as { userActivation?: UserActivation };

    if (!isMore || !userActivation?.hasBeenActive) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    iconRef.current?.animate(shake, { duration: 460, easing: "cubic-bezier(0.36, 0.07, 0.19, 0.97)" });
    countRef.current?.animate(pop, { duration: 360, easing: "cubic-bezier(0.22, 1, 0.36, 1)" });
  }, [count]);

  return { countRef, iconRef };
}
