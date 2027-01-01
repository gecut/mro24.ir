"use client";

import { useEffect, useEffectEvent } from "react";

import { logBrowserFailure } from "@/shared/lib/client";

/** WebOTP is missing in the DOM types of TypeScript. */
type OtpRequest = { otp: { transport: ["sms"] }; signal: AbortSignal };
type OtpContainer = { get: (request: OtpRequest) => Promise<null | { code: string }> };

const isAbort = (error: unknown) => error instanceof Error && error.name === "AbortError";

/**
 * Reads the code out of the SMS while the field is there (WebOTP, Chrome on Android), after the visitor agrees in the
 * question of the browser. Other browsers notice nothing. The SMS must end with `@<host of the shop> #<code>`. After a code
 * it waits for the next one, because the first may be refused or too old.
 */
export function useWebOtp(onCode: (code: string) => void) {
  const receive = useEffectEvent(onCode);

  useEffect(() => {
    if (!("OTPCredential" in window)) return;
    const request = new AbortController();
    const { signal } = request;
    const messages = window.navigator.credentials as unknown as OtpContainer;

    async function listen() {
      const message = await messages.get({ otp: { transport: ["sms"] }, signal });

      if (!message || signal.aborted) return;
      receive(message.code);
      await listen();
    }

    listen().catch((error: unknown) => {
      // The field is gone, or the visitor said no: they type the code.
      if (signal.aborted || isAbort(error)) return;
      logBrowserFailure("warn", { component: "web-otp", event: "web.otp.read_failed" }, error, "The code was not read from the SMS; the visitor types it");
    });

    return () => request.abort();
  }, []);
}
