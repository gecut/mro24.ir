"use client";

import { useEffect, useState } from "react";

import { signedInEvent, signedOutEvent } from "@/shared/lib";
import { fetchCurrentUser } from "@/shared/lib/client";

/** Whether the visitor is signed in, for the parts around every page; false until it is known. */
export function useSiteChromeAccount() {
  const [isMember, setMember] = useState(false);

  useEffect(() => {
    /** Counts everything that makes an answer on its way too old: a newer reading, a sign-out, the end of the header. */
    let revision = 0;

    function refreshAccount() {
      revision += 1;
      const own = revision;

      void fetchCurrentUser()
        .then(() => true)
        // The API client logged a failure; it shows as a guest.
        .catch(() => false)
        .then((answer) => {
          if (own === revision) setMember(answer);
        });
    }

    function clearAccount() {
      revision += 1;
      setMember(false);
    }

    refreshAccount();
    window.addEventListener(signedOutEvent, clearAccount);
    // An inline sign-in (the account gate) keeps the header mounted, so it reads the new account itself.
    window.addEventListener(signedInEvent, refreshAccount);

    return () => {
      revision += 1;
      window.removeEventListener(signedOutEvent, clearAccount);
      window.removeEventListener(signedInEvent, refreshAccount);
    };
  }, []);

  return { isMember };
}
