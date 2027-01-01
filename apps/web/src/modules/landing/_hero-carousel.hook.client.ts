"use client";

import { type KeyboardEvent, type MouseEvent, type PointerEvent, useEffect, useRef, useState } from "react";

import { isDrag, slideAfterDrag } from "./_hero-drag.util";

const restingDrag = { isActive: false, moved: 0, startScroll: 0, startX: 0 };

/** The slides of the home page as a row that scrolls: by touch, by a drag of the mouse, by the arrow keys and by `goTo`. */
export function useHeroCarousel(count: number) {
  const trackRef = useRef<HTMLDivElement>(null);
  const drag = useRef(restingDrag);
  const [activeIndex, setActiveIndex] = useState(0);
  const [isDragging, setDragging] = useState(false);

  useEffect(() => {
    const track = trackRef.current;

    if (!track || count <= 1) return;
    const slides = [...track.children];
    const observer = new IntersectionObserver((entries) => {
      for (const { isIntersecting, target } of entries) if (isIntersecting) setActiveIndex(slides.indexOf(target));
    }, { root: track, threshold: 0.6 });

    for (const slide of slides) observer.observe(slide);

    return () => observer.disconnect();
  }, [count]);

  function goTo(index: number) {
    const next = (index + count) % count;
    const track = trackRef.current;
    const slide = track?.children[next];

    setActiveIndex(next);
    if (!track || !slide) return;
    track.scrollTo({ behavior: "smooth", left: track.scrollLeft + slide.getBoundingClientRect().left - track.getBoundingClientRect().left });
  }

  function endDrag() {
    const { isActive, moved } = drag.current;
    const track = trackRef.current;

    if (!isActive || !track) return;
    drag.current = { ...drag.current, isActive: false };
    setDragging(false);
    if (isDrag(moved)) goTo(slideAfterDrag({ count, current: activeIndex, isRtl: getComputedStyle(track).direction === "rtl", moved }));
  }

  return {
    activeIndex,
    goTo,
    isDragging,
    onKeyDown: (event: KeyboardEvent) => {
      if (count <= 1 || (event.key !== "ArrowLeft" && event.key !== "ArrowRight")) return;
      event.preventDefault();
      goTo(activeIndex + (event.key === "ArrowLeft" ? 1 : -1));
    },
    trackProps: {
      onClickCapture: (event: MouseEvent) => {
        // `detail` is 0 for a press by the keyboard, which never follows a drag.
        if (event.detail === 0 || !isDrag(drag.current.moved)) return;
        event.preventDefault();
        event.stopPropagation();
        drag.current = restingDrag;
      },
      // The browser would drag the picture or its link instead of the row.
      onDragStart: (event: { preventDefault: () => void }) => event.preventDefault(),
      onPointerCancel: endDrag,
      onPointerDown: (event: PointerEvent<HTMLDivElement>) => {
        drag.current = restingDrag;
        if (event.pointerType !== "mouse" || event.button !== 0 || count <= 1) return;
        drag.current = { isActive: true, moved: 0, startScroll: event.currentTarget.scrollLeft, startX: event.clientX };
      },
      onPointerMove: (event: PointerEvent<HTMLDivElement>) => {
        if (!drag.current.isActive) return;
        drag.current = { ...drag.current, moved: event.clientX - drag.current.startX };
        if (!isDrag(drag.current.moved)) return;
        // Only a drag takes the pointer: a captured press would never reach the link of the slide.
        if (!event.currentTarget.hasPointerCapture(event.pointerId)) event.currentTarget.setPointerCapture(event.pointerId);
        setDragging(true);
        event.currentTarget.scrollLeft = drag.current.startScroll - drag.current.moved;
      },
      onPointerLeave: endDrag,
      onPointerUp: endDrag,
      ref: trackRef,
    },
  };
}
