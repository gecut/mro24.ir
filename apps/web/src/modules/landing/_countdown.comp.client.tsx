"use client";

import { ClockCircle } from "@solar-icons/react-perf/category/time/Linear";
import { Fragment } from "react";

import { formatPaddedNumber } from "@/shared/lib";

import { useLandingCountdown } from "./countdown.feature.client";

/** The time left as `04:31:09` in a white pill. It keeps its room before the first second, so nothing moves. */
export function Countdown({ endsAt }: { endsAt: string }) {
  const left = useLandingCountdown(endsAt);

  return (
    // A clock that is read aloud every second helps nobody, so it is announced only when somebody asks for it.
    <div
      aria-label="زمان باقی‌مانده تا پایان آفر"
      className="flex min-h-11 min-w-32 items-center gap-2 rounded-xl bg-background px-3.5 py-2 text-foreground tabular-nums sm:px-4"
      role="timer"
    >
      <ClockCircle className="shrink-0 text-primary" size={18} />
      {left === null ? null : (
        <span className="inline-flex mt-0.5 text-red-700 items-center gap-1.5" dir="ltr">
          {[left.hours, left.minutes, left.seconds].map((part, index) => (
            <Fragment key={index}>
              {index > 0 ? <span className="text-xs font-black text-muted">:</span> : null}
              <span className="text-xs font-black sm:text-sm">{formatPaddedNumber(part)}</span>
            </Fragment>
          ))}
        </span>
      )}
    </div>
  );
}
