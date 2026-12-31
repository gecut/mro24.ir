"use client";

import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";

import { authReturnParam } from "@/shared/lib";
import { fetchCurrentUser, useAddressParam } from "@/shared/lib/client";

import { signInTarget } from "./_destination.util";

/** The sign-in page: where it goes afterwards, and visitors who arrive signed in and go there at once. */
export function useAuthPage() {
  const router = useRouter();
  const target = signInTarget(useAddressParam(authReturnParam));
  // Decided when the page opens: signing in here must not skip the password step of a new customer.
  const [isMember, setMember] = useState(false);
  /** The visitor went to another page while the shop still checked the code or the password. */
  const isLeftRef = useRef(false);

  useEffect(() => {
    isLeftRef.current = false;
    // A guest is refused here, which is what the page is for. A lost connection shows up with the first press.
    fetchCurrentUser().then(() => setMember(true), () => undefined);

    return () => {
      isLeftRef.current = true;
    };
  }, []);

  const goOn = useCallback(() => {
    if (isLeftRef.current) return;
    // Before the navigation: the router may keep «go to the sign-in page» for this address, from when the visitor was a guest.
    router.refresh();
    router.replace(target);
  }, [router, target]);

  useEffect(() => {
    if (isMember) goOn();
  }, [goOn, isMember]);

  return { goOn, isMember };
}
