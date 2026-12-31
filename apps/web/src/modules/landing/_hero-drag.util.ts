/** Less than this many pixels is a press that trembled, not a drag. */
const pressTremble = 6;
/** From here on a drag leads to the slide beside it; a shorter one falls back. */
const turnDistance = 45;

/** Whether the pointer moved the slides, so that its release is no press on their link. */
export function isDrag(moved: number): boolean {
  return Math.abs(moved) > pressTremble;
}

type Drag = { count: number; current: number; isRtl: boolean; moved: number };

/** The slide that a drag of `moved` pixels to the right ends on. */
export function slideAfterDrag({ count, current, isRtl, moved }: Drag): number {
  if (Math.abs(moved) <= turnDistance) return current;
  const isNext = isRtl ? moved > 0 : moved < 0;

  return Math.max(0, Math.min(count - 1, current + (isNext ? 1 : -1)));
}
