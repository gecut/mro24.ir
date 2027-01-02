"use client";

import { type CSSProperties, type KeyboardEvent, type PointerEvent, useLayoutEffect, useRef } from "react";

export type BellToggleSize = "sm" | "md" | "lg";

export type BellToggleProps = {
  className?: string;
  offLabel: string;
  onLabel: string;
  onPress: () => void;
  /** A pointer is down on the bell: for what a press is about to need. */
  onPressStart?: () => void;
  pressed: boolean;
  /** In pixels. */
  radius: number;
  size: BellToggleSize;
};

const SEGMENT_EASE = "cubic-bezier(0.77, 0, 0.175, 1)";
const RING = { amplitude: 17, duration: 820, passes: 5 };
/** Text, icon, padding and gap in pixels. */
const SIZES: Record<BellToggleSize, readonly [number, number, number, number, number]> = {
  lg: [40, 13, 16, 18, 8],
  md: [40, 12.5, 15, 16, 8],
  sm: [36, 8.5, 11, 4, 3],
};
const SIZE_CLASSES: Record<BellToggleSize, string> = {
  lg: "h-11! w-full whitespace-nowrap sm:h-11! sm:px-5 sm:text-sm",
  md: "h-11! w-full whitespace-nowrap sm:h-10! sm:px-4 sm:text-xs",
  sm: "h-11! w-full whitespace-nowrap sm:h-9! sm:gap-1.5 sm:px-2.5 sm:text-[11px]",
};
const LABEL_CLASS = "justify-self-center inline-flex items-center whitespace-nowrap leading-none opacity-0 blur-[2px] [grid-area:1/1] [transition:opacity_200ms_ease,filter_200ms_ease] motion-reduce:blur-none! motion-reduce:[transition:opacity_200ms_ease]";
const WAVE_CLASS = "pointer-events-none absolute -top-[3px] h-3.5 w-3.5 fill-none stroke-current opacity-0 [stroke-linecap:round] [stroke-width:1.6]";

const passOffset = (pass: number) => 1 - (1 - (pass + 2 / 3) / (RING.passes + 1)) ** 0.6;
const passStrength = (pass: number) => 1 - pass / RING.passes;
const passes = Array.from({ length: RING.passes }, (_, pass) => pass);

const ringKeyframes = (): Keyframe[] => [
  { easing: SEGMENT_EASE, offset: 0, transform: "rotate(0deg)" },
  ...passes.map((pass) => ({
    easing: SEGMENT_EASE,
    offset: passOffset(pass),
    transform: `rotate(${(RING.amplitude * passStrength(pass) * (pass % 2 ? 1 : -1)).toFixed(2)}deg)`,
  })),
  { offset: 1, transform: "rotate(0deg)" },
];

/** The bell of a sold-out product: it rings when a press turned it on. */
export function BellToggle({ className = "", offLabel, onLabel, onPress, onPressStart, pressed, radius, size }: BellToggleProps) {
  const rootRef = useRef<HTMLSpanElement>(null);
  const glyphRef = useRef<HTMLSpanElement>(null);
  const waveLeft = useRef<SVGSVGElement>(null);
  const waveRight = useRef<SVGSVGElement>(null);
  /** The last press came from a pointer, and what it asked for has not happened yet. */
  const isRingDue = useRef(false);
  const lastInput = useRef<"keyboard" | "pointer">("pointer");
  const [height, fontSize, iconSize, padding, gap] = SIZES[size];

  useLayoutEffect(() => {
    const isDue = isRingDue.current && !window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    isRingDue.current = false;
    if (!pressed || !isDue) return;
    glyphRef.current?.animate(ringKeyframes(), { duration: RING.duration, easing: "linear" });
    for (const pass of passes) {
      const side = pass % 2 ? waveRight.current : waveLeft.current;

      side?.animate(
        [
          { opacity: 0, transform: "scale(0.55)" },
          { offset: 0.3, opacity: 0.9 * passStrength(pass) },
          { opacity: 0, transform: "scale(1.25)" },
        ],
        { delay: passOffset(pass) * RING.duration, duration: 380, easing: "ease-out" },
      );
    }
  }, [pressed]);

  const hold = (event: PointerEvent<HTMLButtonElement>) => {
    lastInput.current = "pointer";
    onPressStart?.();
    if (event.button === 0 && rootRef.current) rootRef.current.dataset.pressed = "";
  };
  const release = () => {
    if (rootRef.current) delete rootRef.current.dataset.pressed;
  };
  const noteKey = (event: KeyboardEvent<HTMLButtonElement>) => {
    if (event.key === "Enter" || event.key === " ") lastInput.current = "keyboard";
  };

  return (
    <span
      ref={rootRef}
      className={`group relative grid w-full max-w-full grid-cols-1 select-none [-webkit-touch-callout:none] [transition:scale_160ms_cubic-bezier(0.23,1,0.32,1)] data-[pressed]:scale-[0.97] motion-reduce:data-[pressed]:scale-100 ${className}`}
      data-on={pressed ? "true" : "false"}
      style={{
        "--bt-fs": `${fontSize}px`,
        "--bt-gap": `${gap}px`,
        "--bt-h": `${height}px`,
        "--bt-icon": `${iconSize}px`,
        "--bt-px": `${padding}px`,
        "--bt-radius": `${radius}px`,
      } as CSSProperties}
    >
      <button
        // The whole control shrinks around it, not the button alone.
        data-press="own"
        aria-label={pressed ? onLabel : offLabel}
        aria-pressed={pressed}
        className={`m-0 inline-flex max-w-full cursor-pointer touch-manipulation items-center justify-center border-0 leading-none font-bold tracking-[0.01em] outline-none [-webkit-tap-highlight-color:transparent] [font-family:inherit] [grid-area:1/1] [gap:var(--bt-gap)] [height:var(--bt-h)] [padding:0_var(--bt-px)] [border-radius:var(--bt-radius)] [background:var(--surface-secondary)] [color:var(--foreground)] [font-size:var(--bt-fs)] [transition:background-color_200ms_ease,color_200ms_ease] group-data-[on=true]:[background:var(--primary)] group-data-[on=true]:[color:var(--primary-foreground)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus [@media(hover:hover)_and_(pointer:fine)]:hover:[background:color-mix(in_srgb,var(--foreground)_6%,var(--surface-secondary))] [@media(hover:hover)_and_(pointer:fine)]:group-data-[on=true]:hover:[background:color-mix(in_srgb,var(--primary-foreground)_6%,var(--primary))] ${SIZE_CLASSES[size]}`}
        onClick={() => {
          isRingDue.current = lastInput.current === "pointer";
          onPress();
        }}
        onKeyDown={noteKey}
        onPointerCancel={release}
        onPointerDown={hold}
        onPointerLeave={release}
        onPointerUp={release}
        type="button"
      >
        <span aria-hidden="true" className="relative inline-flex flex-none items-center justify-center [width:var(--bt-icon)] [height:var(--bt-icon)]">
          <span
            ref={glyphRef}
            className="inline-grid place-items-center [grid-area:1/1] [width:var(--bt-icon)] [height:var(--bt-icon)] [transform-origin:50%_16%] [&_svg]:h-full [&_svg]:w-full"
          >
            <svg fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" viewBox="0 0 24 24">
              <path d="M20 18.5011L18.349 7.93407C17.8603 4.80601 15.166 2.5 12 2.5C8.83398 2.5 6.13971 4.80601 5.65098 7.93407L4 18.5011" />
              <path d="M20 18.5C20 16.8431 16.4183 15.5 12 15.5C7.58172 15.5 4 16.8431 4 18.5C4 20.1569 7.58172 21.5 12 21.5C16.4183 21.5 20 20.1569 20 18.5Z" />
              <path d="M13 18.5H11" />
            </svg>
          </span>
          <svg ref={waveLeft} className={`${WAVE_CLASS} start-[calc(100%-2px)] origin-bottom-right`} viewBox="0 0 14 14">
            <path d="M14 8a6 6 0 0 0-6 6" />
            <path d="M14 4A10 10 0 0 0 4 14" />
          </svg>
          <svg ref={waveRight} className={`${WAVE_CLASS} end-[calc(100%-2px)] origin-bottom-left`} viewBox="0 0 14 14">
            <path d="M0 8a6 6 0 0 1 6 6" />
            <path d="M0 4a10 10 0 0 1 10 10" />
          </svg>
        </span>
        <span aria-hidden="true" className="inline-grid grid-cols-1 items-center justify-items-center text-center leading-none sm:grid-cols-[max-content]">
          <span className={`${LABEL_CLASS} group-data-[on=false]:opacity-100 group-data-[on=false]:blur-none`}>{offLabel}</span>
          <span className={`${LABEL_CLASS} group-data-[on=true]:opacity-100 group-data-[on=true]:blur-none`}>{onLabel}</span>
        </span>
      </button>
    </span>
  );
}
