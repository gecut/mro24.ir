"use client";

import { useSyncExternalStore } from "react";

export type TimeLeft = { days: number; hours: number; minutes: number; seconds: number };

const second = 1_000;

function everySecond(notify: () => void) {
  const timer = setInterval(notify, second);

  return () => clearInterval(timer);
}

/** The whole seconds from `now` until `endsAt`, as days, hours, minutes and seconds; zeros from the end on. */
export function timeLeft(endsAt: string, now: number): TimeLeft {
  const total = Math.max(0, Math.ceil((Date.parse(endsAt) - now) / second));

  return {
    days: Math.floor(total / 86_400),
    hours: Math.floor((total % 86_400) / 3_600),
    minutes: Math.floor((total % 3_600) / 60),
    seconds: total % 60,
  };
}

/** The time until `endsAt`, new every second. Null on the server and in the first render, because a stored page knows no time. */
export function useLandingCountdown(endsAt: string): null | TimeLeft {
  const now = useSyncExternalStore(everySecond, () => Math.floor(Date.now() / second) * second, () => null);

  return now === null ? null : timeLeft(endsAt, now);
}
