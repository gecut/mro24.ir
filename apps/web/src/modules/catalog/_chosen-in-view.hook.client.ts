"use client";

import { useLayoutEffect, useRef } from "react";

/**
 * Keeps the pressed item of a sideways row in view, at once. It moves the row alone, never the page as `scrollIntoView`
 * would.
 */
export function useChosenInView(chosen: null | string) {
  const row = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const item = row.current?.querySelector('[aria-pressed="true"]');

    if (!row.current || !item) return;
    const { scrollPaddingLeft, scrollPaddingRight } = getComputedStyle(row.current);
    const bounds = row.current.getBoundingClientRect();
    const { left, right } = item.getBoundingClientRect();
    // How far the item sticks out on each side. Screen coordinates, so it holds from right to left too.
    const beforeLeft = left - bounds.left - (Number.parseFloat(scrollPaddingLeft) || 0);
    const pastRight = right - bounds.right + (Number.parseFloat(scrollPaddingRight) || 0);
    const shift = beforeLeft < 0 ? beforeLeft : Math.max(0, pastRight);

    if (shift !== 0) row.current.scrollBy({ behavior: "instant", left: shift });
  }, [chosen]);

  return row;
}
