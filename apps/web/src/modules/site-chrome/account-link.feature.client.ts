"use client";

import { useRouter } from "next/navigation";

import { useAccountGate, visitorHint } from "@/shared/lib/client";

/**
 * The way to the dashboard. A member goes there; a guest signs in in the modal first. With a `reason` the modal says it and the
 * dashboard opens after the sign-in; without one the guest only signs in and stays on the page.
 */
export function useSiteChromeAccountLink(reason?: string) {
  const router = useRouter();
  const openAccountGate = useAccountGate();

  /** Whether a press opens the sign-in modal. */
  const needsSignIn = () => !visitorHint(document.cookie).session;

  function follow() {
    // The server checks the session of the page anyway, so the press never waits for the API.
    if (!needsSignIn()) router.push("/profile");
    else if (reason === undefined) openAccountGate();
    else openAccountGate({ goTo: "/profile", reason });
  }

  return { follow, needsSignIn };
}
