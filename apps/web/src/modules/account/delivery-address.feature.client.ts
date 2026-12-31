"use client";

import { useCallback, useEffect, useRef, useState } from "react";

import type { Notice } from "@/shared/lib";

import { browserApi, readableApiError, useAccountGate, useSessionChange, visitorHint } from "@/shared/lib/client";

import type { AccountAddress } from "./profile.types";

type AddressId = AccountAddress["id"];

/**
 * The delivery address at hand on every page: the default address of the member, the others to choose from, and the way
 * for a guest to sign in first. The choice is the default address of the account, so the checkout starts with it.
 */
export function useDeliveryAddress() {
  /** Null while nothing is known: for a guest, before the first answer, and when it failed. */
  const [addresses, setAddresses] = useState<AccountAddress[] | null>(null);
  const [pendingId, setPendingId] = useState<AddressId | null>(null);
  const [notice, setNotice] = useState<Notice | null>(null);
  const openAccountGate = useAccountGate();
  /** Counts what makes an answer on its way too old: a newer reading, a choice, the end of the session. */
  const revision = useRef(0);

  const read = useCallback(async () => {
    const own = ++revision.current;
    // The API client logged a failure; the addresses of before stay.
    const answer = await browserApi.customers.listAddresses({}).catch(() => null);

    if (own === revision.current && answer !== null) setAddresses(answer);
  }, []);

  useSessionChange(useCallback((change) => {
    revision.current += 1;
    setAddresses(null);
    setNotice(null);
    if (change === "signed-in") void read();
  }, [read]));

  useEffect(() => {
    // The hint saves a call that is known to answer "nobody".
    if (visitorHint(document.cookie).session) void read();

    return () => {
      revision.current += 1;
    };
  }, [read]);

  /** Shows the list to a member and reads it again, because another page may have changed it. A guest signs in first. */
  function open(show: () => void) {
    setNotice(null);
    if (visitorHint(document.cookie).session) {
      show();
      void read();
    } else {
      // The sign-in itself makes the list be read.
      openAccountGate({ onSignedIn: show, reason: "address" });
    }
  }

  /** True when the shop took the choice. */
  async function choose(addressId: AddressId): Promise<boolean> {
    if (pendingId !== null) return false;
    setPendingId(addressId);
    setNotice(null);
    try {
      await browserApi.customers.setDefaultAddress({ addressId });
      revision.current += 1;
      setAddresses((current) => current?.map((address) => ({ ...address, isDefault: address.id === addressId })) ?? null);

      return true;
    } catch (error) {
      setNotice({ text: readableApiError(error), tone: "danger" });

      return false;
    } finally {
      setPendingId(null);
    }
  }

  return {
    addresses,
    choose,
    /** The address that the next order starts with; null for a guest, without an address, and until it is known. */
    current: addresses?.find(({ isDefault }) => isDefault) ?? null,
    notice,
    open,
    /** The address that is being chosen. */
    pendingId,
  };
}

export type DeliveryAddress = ReturnType<typeof useDeliveryAddress>;
