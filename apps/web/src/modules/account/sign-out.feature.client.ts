"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

import { announceSignedOut, type Tell } from "@/shared/lib";
import { browserApi, isSignedOutError } from "@/shared/lib/client";

/** The way out of the account from the menu and the dashboard. The visitor stays on the page, except on one of the account. */
export function useSignOut(tell: Tell) {
  const router = useRouter();
  const [isPending, setPending] = useState(false);

  async function signOut() {
    setPending(true);
    try {
      await browserApi.auth.signOut({});
    } catch (error) {
      // A session that had ended before is no failure. After any other error the cookie may still work, and the visitor must know.
      if (!isSignedOutError(error)) {
        tell({ title: "خروج انجام نشد. دوباره تلاش کنید.", tone: "danger" });

        return;
      }
    } finally {
      setPending(false);
    }
    // The cart, the header and the server tree follow this event.
    announceSignedOut();
    tell({ title: "از حساب کاربری خارج شدید", tone: "info" });
    if (window.location.pathname.startsWith("/profile")) router.replace("/");
  }

  return { isPending, signOut };
}
