"use client";

import { usePassedMoment } from "@/shared/lib/client";

import type { LandingData } from "./_data.types";

/**
 * The timed offers that still run. The page is stored, so an offer can end while it lies there or while somebody looks at
 * it: it then leaves the row at that moment. Empty when all have ended, and the section hides.
 */
export function useLandingOffers(offers: LandingData["offers"]) {
  const passed = usePassedMoment(offers.map(({ saleEndsAt }) => saleEndsAt));
  const running = offers.filter(({ saleEndsAt }) => Date.parse(saleEndsAt) > passed);

  return {
    /** The next end among the offers, for the countdown; null without any. */
    endsAt: running.map(({ saleEndsAt }) => saleEndsAt).sort((first, second) => Date.parse(first) - Date.parse(second))[0] ?? null,
    offers: running,
  };
}
