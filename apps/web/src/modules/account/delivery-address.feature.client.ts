"use client";

import { useCallback, useEffect, useEffectEvent, useState, useSyncExternalStore } from "react";

import type { Tell } from "@/shared/lib";

import { browserApi, readableApiError, useSessionChange, visitorHint } from "@/shared/lib/client";

import type { AccountAddress } from "./profile.types";

import { addressStoreRevision, readAddressStore, subscribeAddressStore, writeAddressStore } from "./_address-store.service.client";

type AddressId = AccountAddress["id"];

export type DeliveryAddressOptions = {
  /** What the server read for this page; without it the browser asks for the addresses. */
  initial?: AccountAddress[];
  tell: Tell;
};

async function readAddresses(): Promise<void> {
  const before = addressStoreRevision();
  // The API client logged a failure; the addresses of before stay.
  const answer = await browserApi.customers.listAddresses({}).catch(() => null);

  if (answer !== null && before === addressStoreRevision()) writeAddressStore(answer);
}

const withDefault = (list: AccountAddress[], id: AddressId) => list.map((address) => ({ ...address, isDefault: address.id === id }));

/** The addresses of the member and the one that the next order goes to: the default address of the account. */
export function useDeliveryAddress({ initial, tell }: DeliveryAddressOptions) {
  const known = useSyncExternalStore(subscribeAddressStore, readAddressStore, () => null);
  const addresses = known ?? initial ?? null;
  const current = addresses?.find(({ isDefault }) => isDefault) ?? addresses?.[0] ?? null;
  /** Decided when the list is opened: the page itself is the same for everybody. */
  const [isMember, setMember] = useState(initial !== undefined);

  useSessionChange(useCallback((change) => {
    writeAddressStore(null);
    setMember(change === "signed-in");
    if (change === "signed-in") void readAddresses();
  }, []));

  const start = useEffectEvent(() => {
    if (initial) writeAddressStore(initial);
    // The hint saves a call that is known to answer "nobody".
    else if (readAddressStore() === null && visitorHint(document.cookie).session) void readAddresses();
  });

  useEffect(() => start(), []);

  /** Shows a change at once and takes it back when the shop refuses it. */
  async function change(next: AccountAddress[], request: Promise<unknown>, refused: string): Promise<boolean> {
    writeAddressStore(next);
    const own = addressStoreRevision();

    try {
      await request;

      return true;
    } catch (error) {
      tell({ description: readableApiError(error), title: refused, tone: "danger" });
      if (own === addressStoreRevision()) writeAddressStore(addresses);

      return false;
    }
  }

  return {
    addresses,
    /** Makes it the default address. The text of the success belongs to the place. */
    async choose(address: AccountAddress, title: string) {
      if (addresses === null || address.id === current?.id) return;
      const isDone = await change(withDefault(addresses, address.id), browserApi.customers.setDefaultAddress({ addressId: address.id }), "انتخاب آدرس ناموفق بود");

      if (isDone) tell({ description: address.label ? `${address.label} — ${address.city}` : address.city, title, tone: "success" });
    },
    current,
    /** False for a guest. Good once the list was opened. */
    isMember,
    /** Shows the list and reads it again, because another tab may have changed it. */
    open(show: () => void) {
      const isKnown = visitorHint(document.cookie).session;

      setMember(isKnown);
      show();
      if (isKnown) void readAddresses();
    },
    async remove(id: AddressId) {
      if (addresses === null) return;
      const isDone = await change(addresses.filter((address) => address.id !== id), browserApi.customers.removeAddress({ addressId: id }), "حذف آدرس ناموفق بود");

      if (isDone) tell({ title: "آدرس حذف شد", tone: "info" });
    },
    /** Takes an address that the sheet saved: a new one or a changed one. */
    take(saved: AccountAddress) {
      const isKnown = addresses?.some(({ id }) => id === saved.id);
      const next = isKnown ? addresses?.map((address) => (address.id === saved.id ? saved : address)) : [...(addresses ?? []), saved];

      writeAddressStore(saved.isDefault ? withDefault(next ?? [], saved.id) : (next ?? []));
    },
  };
}

export type DeliveryAddress = ReturnType<typeof useDeliveryAddress>;
