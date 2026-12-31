"use client";

import { ClockCircle } from "@solar-icons/react-perf/category/time/Linear";

import { formatNumber, formatPaddedNumber } from "@/shared/lib";

import { useLandingCountdown } from "./countdown.feature.client";

type CountdownProps = { endsAt: string };

/** The time left as `2 روز 04:31:09` in a white pill. It keeps its room before the first second, so nothing moves. */
export function Countdown({ endsAt }: CountdownProps) {
  const left = useLandingCountdown(endsAt);

  return (
    // A clock that is read aloud every second helps nobody, so it is announced only when somebody asks for it.
    <div
      aria-label="زمان باقی‌مانده تا پایان نخستین پیشنهاد"
      className="bg-background text-sale type-label min-h-control-sm rounded-soft flex min-w-36 items-center gap-2 px-4 font-semibold tabular-nums"
      role="timer"
    >
      <ClockCircle aria-hidden="true" className="text-accent size-5 shrink-0" />
      {left === null ? null : (
        <>
          {left.days > 0 ? <span>{formatNumber(left.days)} روز</span> : null}
          <bdi dir="ltr">{[left.hours, left.minutes, left.seconds].map((part) => formatPaddedNumber(part)).join(" : ")}</bdi>
        </>
      )}
    </div>
  );
}
