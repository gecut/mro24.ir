"use client";

import { formatNumber, formatPaddedNumber } from "@/shared/lib";

import { useLandingCountdown } from "./countdown.feature.client";

type CountdownProps = { endsAt: string };

/** The time left as `2 روز 04:31:09`. It keeps its room before the first second, so nothing moves. */
export function Countdown({ endsAt }: CountdownProps) {
  const left = useLandingCountdown(endsAt);

  return (
    // A clock that is read aloud every second helps nobody, so it is announced only when somebody asks for it.
    <div aria-label="زمان باقی‌مانده تا پایان نخستین پیشنهاد" className="type-label min-h-control-sm flex min-w-32 items-center gap-2 tabular-nums" role="timer">
      {left === null ? null : (
        <>
          {left.days > 0 ? <span>{formatNumber(left.days)} روز</span> : null}
          <bdi dir="ltr">{[left.hours, left.minutes, left.seconds].map((part) => formatPaddedNumber(part)).join(":")}</bdi>
        </>
      )}
    </div>
  );
}
