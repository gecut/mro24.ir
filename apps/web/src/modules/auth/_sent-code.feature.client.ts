"use client";

import { useRef } from "react";

import { normalizeIranMobile } from "@nexload-sdk/persian/mobile";

import { RESEND_PAUSE_MS, useResendTimer } from "./resend-timer.feature.client";

/** The codes that were sent, by phone number: the token of a code is good for its own number only. */
export type SentCodes = Map<string, { challengeToken: string; sentAt: number }>;

/** The visitor may write the same number with and without its zero; the shop counts both as one. */
const keyOf = (phone: string) => normalizeIranMobile(phone) ?? phone;

/** A code that is asked for with a phone number, and the wait before another one. */
export function useSentCode(
  requestCode: (phone: string) => Promise<{ challengeToken: string }>,
  /** Keeps the codes when they must outlive the form that asked for them. */
  keptCodes?: () => SentCodes,
) {
  const ownCodesRef = useRef<SentCodes>(new Map());
  const codes = () => keptCodes?.() ?? ownCodesRef.current;
  const { secondsLeft, start } = useResendTimer();

  return {
    /**
     * Sends a code, or goes on with the one that this number got less than a minute ago: the CMS would refuse another
     * one, and that one is still good.
     */
    async ask(phone: string) {
      const last = codes().get(keyOf(phone));

      if (last && Date.now() - last.sentAt < RESEND_PAUSE_MS) {
        start(last.sentAt);

        return;
      }
      const { challengeToken } = await requestCode(phone);

      codes().set(keyOf(phone), { challengeToken, sentAt: Date.now() });
      start();
    },
    /** Call it when the code of this number was used, so nobody goes on with it. */
    forget: (phone: string) => void codes().delete(keyOf(phone)),
    /** Seconds until another code may be asked for. */
    secondsLeft,
    /** The token of the code that this number got, or `null` when it got none. */
    tokenFor: (phone: string) => codes().get(keyOf(phone))?.challengeToken ?? null,
  };
}
