"use client";

import { useRouter } from "next/navigation";
import { useCallback, useRef, useState } from "react";

import type { AccountGateRequest, OpenAccountGate } from "@/shared/lib/client";

import { signInTarget } from "./_destination.util";
import { type AuthCodes, newAuthCodes } from "./auth-flow.feature.client";

/** The one account gate of the storefront: what it asks for, and what goes on after the sign-in. */
export function useAccountGateRequest() {
  const router = useRouter();
  const [request, setRequest] = useState<AccountGateRequest>({});
  const [isOpen, setOpen] = useState(false);
  // What the visitor wants at this moment: the answer of a sign-in may come after the gate was closed, or opened for something else.
  const wantedRef = useRef<AccountGateRequest | null>(null);
  const codesRef = useRef<AuthCodes>(newAuthCodes());

  const open = useCallback<OpenAccountGate>((next = {}) => {
    wantedRef.current = next;
    setRequest(next);
    setOpen(true);
  }, []);

  return {
    /** Gives the press up; nothing runs. */
    close: () => {
      wantedRef.current = null;
      setOpen(false);
    },
    /** The codes of the sign-in in the gate: a gate that opens again goes on with a code that is still good. */
    codesRef,
    isOpen,
    open,
    /** Kept after the gate closed, so its text stays while it fades. */
    reason: request.reason,
    /** Closes the gate and goes on with what the visitor wants; nothing runs when they gave it up. */
    signedIn: () => {
      const wanted = wantedRef.current;

      wantedRef.current = null;
      setOpen(false);
      if (wanted?.onSignedIn) wanted.onSignedIn();
      else if (wanted?.goTo) {
        // Before the navigation: the router may keep the answer for a guest for this address.
        router.refresh();
        router.push(signInTarget(wanted.goTo));
      }
    },
  };
}
