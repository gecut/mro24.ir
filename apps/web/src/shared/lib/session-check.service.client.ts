"use client";

import { fetchCurrentUser } from "./current-user.service.client";
import { isSignedOutError } from "./signed-out-error.util";
import { visitorHint } from "./visitor-hint.util";

/**
 * Who asks at this moment. `expired` had a session and has none now; `unknown` means that the shop did not answer, which says
 * nothing about the visitor.
 */
export type SessionCheck = "expired" | "guest" | "member" | "unknown";

/** Asks the shop whether the session is still good, before a step that needs it. */
export async function checkSession(): Promise<SessionCheck> {
  if (!visitorHint(document.cookie).session) return "guest";
  try {
    await fetchCurrentUser();

    return "member";
  } catch (error) {
    return isSignedOutError(error) ? "expired" : "unknown";
  }
}
