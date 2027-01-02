"use client";

import { type CSSProperties, type MouseEvent, type PointerEvent, useEffect, useLayoutEffect, useRef, useState } from "react";

export type PulseHeartProps = {
  className?: string;
  /** In pixels. */
  corner: number;
  label: string;
  liked: boolean;
  mobileSize: number;
  onPress: () => void;
  /** The ground behind the heart. */
  pillColor: string;
  size: number;
};

const DURATION = 560;
/** The share of the pulse after which the heart has its new colour and grows again. */
const OUT = 0.4;
const DOT_SIZE = 0.3;
const OVERSHOOT = 1.7;
const BEAT = 0.03;

const back = (part: number) => 1 + (OVERSHOOT + 1) * (part - 1) ** 3 + OVERSHOOT * (part - 1) ** 2;

/** How far the heart has shrunk to its dot: 0 at rest, 1 as a dot. */
function swellOf(part: number): number {
  if (part <= 0) return 0;

  return part < OUT ? 1 - (1 - part / OUT) ** 3 : 1 - back((part - OUT) / (1 - OUT));
}

/** The heart of a product: a press shrinks it to a dot, and it comes back in the other colour. */
export function PulseHeart({ className = "", corner, label, liked, mobileSize, onPress, pillColor, size }: PulseHeartProps) {
  const [shown, setShown] = useState(liked);
  const rootRef = useRef<HTMLButtonElement>(null);
  const pillRef = useRef<HTMLSpanElement>(null);
  const glyphRef = useRef<SVGGElement>(null);
  const frame = useRef(0);
  const isViaPointer = useRef(false);
  const wanted = useRef(liked);

  // While the heart moves it keeps its own time and reads the last answer at the end.
  useEffect(() => {
    wanted.current = liked;
    if (frame.current === 0) setShown(liked);
  }, [liked]);

  // A change without a pulse takes no time at all.
  useLayoutEffect(() => {
    const root = rootRef.current;

    if (root?.dataset.instant === undefined) return;
    root.getBoundingClientRect();
    delete root.dataset.instant;
  }, [shown]);

  useEffect(() => () => {
    cancelAnimationFrame(frame.current);
    frame.current = 0;
  }, []);

  function pulse(next: boolean) {
    const [root, pill, glyph] = [rootRef.current, pillRef.current, glyphRef.current];

    if (!root || !pill || !glyph) return;
    root.dataset.running = "";
    let isSwapped = false;
    const start = performance.now();
    const step = (now: number) => {
      const part = Math.min(1, (now - start) / DURATION);
      const swell = swellOf(part);

      glyph.setAttribute("transform", `translate(12 12) scale(${1 - (1 - DOT_SIZE) * swell}) translate(-12 -12)`);
      pill.style.transform = `scale(${1 - BEAT * swell})`;
      if (!isSwapped && part >= OUT) {
        isSwapped = true;
        root.dataset.liked = String(next);
        setShown(next);
      }
      if (part < 1) {
        frame.current = requestAnimationFrame(step);

        return;
      }
      frame.current = 0;
      glyph.removeAttribute("transform");
      pill.style.transform = "";
      delete root.dataset.running;
      setShown(wanted.current);
    };

    frame.current = requestAnimationFrame(step);
  }

  const isStill = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const hold = (event: PointerEvent<HTMLButtonElement>) => {
    if (event.button !== 0) return;
    isViaPointer.current = true;
    if (!isStill() && rootRef.current) rootRef.current.dataset.pressed = "";
  };
  const release = () => {
    if (rootRef.current) delete rootRef.current.dataset.pressed;
  };
  const press = (event: MouseEvent<HTMLButtonElement>) => {
    if (frame.current !== 0) return;
    const isPointer = isViaPointer.current && event.detail !== 0;

    isViaPointer.current = false;
    onPress();
    if (isPointer && !isStill()) pulse(!liked);
    else if (rootRef.current) rootRef.current.dataset.instant = "";
  };

  return (
    <button
      data-press="own"
      ref={rootRef}
      aria-label={label}
      aria-pressed={liked}
      className={`group relative m-0 inline-flex cursor-pointer touch-manipulation select-none items-center justify-center border-0 bg-transparent p-0 outline-none rounded-[var(--ph-corner)] [--ph-size:var(--ph-mobile-size)] [--ph-stroke:var(--ph-mobile-stroke)] sm:[--ph-size:var(--ph-desktop-size)] sm:[--ph-stroke:var(--ph-desktop-stroke)] [-webkit-tap-highlight-color:transparent] [-webkit-touch-callout:none] [transition:transform_160ms_cubic-bezier(0.23,1,0.32,1)] data-[pressed]:[transform:scale(0.97)] focus-visible:outline-offset-[3px] focus-visible:[outline:2px_solid_color-mix(in_srgb,var(--ph-liked)_60%,transparent)] motion-reduce:transition-none ${className}`}
      data-liked={String(shown)}
      onClick={press}
      onKeyDown={() => {
        isViaPointer.current = false;
      }}
      onPointerCancel={() => {
        isViaPointer.current = false;
        release();
      }}
      onPointerDown={hold}
      onPointerLeave={release}
      onPointerUp={release}
      style={{
        "--ph-corner": `${corner}px`,
        "--ph-desktop-size": `${size}px`,
        "--ph-desktop-stroke": `${(1.5 * size) / 24}px`,
        "--ph-liked": "#ef4444",
        "--ph-mobile-size": `${mobileSize}px`,
        "--ph-mobile-stroke": `${(1.5 * mobileSize) / 24}px`,
        "--ph-pill": pillColor,
      } as CSSProperties}
      type="button"
    >
      <span
        ref={pillRef}
        className="inline-flex h-full w-full origin-center items-center justify-center rounded-[var(--ph-corner)] p-0 [background:var(--ph-pill)]"
      >
        <span
          aria-hidden="true"
          className="block h-[var(--ph-size)] w-[var(--ph-size)] origin-center text-muted [transition:color_160ms_ease] group-data-[liked=true]:[color:var(--ph-liked)] group-data-[running]:transition-none group-data-[instant]:transition-none [&_svg]:block [&_svg]:h-full [&_svg]:w-full [&_svg]:overflow-visible [&_svg]:fill-none [&_svg]:stroke-current [&_svg]:[stroke-width:var(--ph-stroke)] [&_svg]:[stroke-linecap:round] [&_svg]:[stroke-linejoin:round] group-data-[liked=true]:[&_svg]:fill-current [@media(hover:hover)_and_(pointer:fine)]:group-hover:group-data-[liked=false]:[color:color-mix(in_srgb,var(--muted)_45%,var(--ph-liked))]"
        >
          <svg viewBox="0 0 24 24">
            <g ref={glyphRef}>
              <path
                d="M2 8.69444C2 13.0348 7.58942 17.858 10.4107 19.9677C11.3601 20.6776 12.6399 20.6776 13.5893 19.9677C16.4106 17.858 22 13.0348 22 8.69444C22 5.82563 19.8947 3.5 17 3.5C15.5 3.5 14 4 12 6C10 4 8.5 3.5 7 3.5C4.10526 3.5 2 5.82563 2 8.69444Z"
                vectorEffect="non-scaling-stroke"
              />
            </g>
          </svg>
        </span>
      </span>
    </button>
  );
}
