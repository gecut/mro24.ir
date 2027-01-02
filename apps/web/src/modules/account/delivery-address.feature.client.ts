"use client";

import { ORPCError } from "@orpc/client";
import { MutationObserver, type QueryKey, useQuery } from "@tanstack/react-query";
import { useCallback, useEffect, useEffectEvent, useState, useSyncExternalStore } from "react";

import type { Tell } from "@/shared/lib";

import { apiQueries, browserApi, readableApiError, rememberPerson, shopQueryClient, useSessionChange, visitorHint } from "@/shared/lib/client";

import type { AccountAddress } from "./profile.types";

type AddressId = AccountAddress["id"];
type Edit = (list: AccountAddress[]) => AccountAddress[];

export type DeliveryAddressOptions = {
  /** What the server read for this page; without it the browser asks for the addresses. */
  initial?: AccountAddress[];
  tell: Tell;
};

const queryKey: QueryKey = apiQueries.customers.listAddresses.queryKey({ input: {} });
/** One list for the header and the dashboard: a choice in one shows in the other. Only an event makes it old. */
const addressList = { ...apiQueries.customers.listAddresses.queryOptions({ input: {} }), staleTime: Infinity };
const readList = () => shopQueryClient().getQueryData<AccountAddress[]>(queryKey);
const writeList = (list: AccountAddress[] | ((now: AccountAddress[] | undefined) => AccountAddress[] | undefined)) =>
  shopQueryClient().setQueryData<AccountAddress[]>(queryKey, list);
const never = () => () => {};

const withDefault = (list: AccountAddress[], id: AddressId) => list.map((address) => ({ ...address, isDefault: address.id === id }));

/** Writes what the shop confirmed. A list on its way is older than that, so it is read again afterwards. */
async function confirm(edit: () => void, isSamePerson: () => boolean): Promise<void> {
  const client = shopQueryClient();
  const isReading = client.isFetching({ queryKey }) > 0;

  await client.cancelQueries({ queryKey });
  if (!isSamePerson()) return;
  edit();
  if (isReading) void client.invalidateQueries({ queryKey });
}

/** Shows a change at once and takes it back when the shop refuses it. `shown` is the list that the visitor sees. */
async function change(edit: Edit, shown: AccountAddress[], send: () => Promise<unknown>): Promise<void> {
  const client = shopQueryClient();
  const isSamePerson = rememberPerson();
  let before: AccountAddress[] | undefined;
  let written: AccountAddress[] | undefined;

  await new MutationObserver(client, {
    mutationFn: () => {
      // It waited for the change before it, and somebody else may be there now: then it is not theirs to send.
      if (!isSamePerson()) throw new ORPCError("UNAUTHORIZED");

      return send();
    },
    mutationKey: queryKey,
    onError: () => {
      if (!isSamePerson()) return;
      // Only while the list is still the one of this change; otherwise the shop decides what is true.
      if (before && readList() === written) writeList(before);
      else void client.invalidateQueries({ queryKey });
    },
    onMutate: async () => {
      // A list on its way is older than this change.
      await client.cancelQueries({ queryKey });
      if (!isSamePerson()) return;
      before = readList();
      written = writeList(edit(before ?? shown));
    },
    onSuccess: async () => {
      // Another person, or the same one after a new password or name: nothing is written, the list is read again.
      if (!isSamePerson()) return void client.invalidateQueries({ queryKey });
      await confirm(() => {
        // Again, as a list that was read meanwhile lacks it. A later change that still waits is not written over.
        if (client.isMutating({ mutationKey: queryKey }) === 1) writeList((now) => now && edit(now));
      }, isSamePerson);
    },
    // One after the other, so that the shop gets the changes in the order of the presses.
    scope: { id: "addresses" },
  }).mutate();
}

/** The addresses of the member and the one that the next order goes to: the default address of the account. */
export function useDeliveryAddress({ initial, tell }: DeliveryAddressOptions) {
  /** Decided when the list is opened: the page itself is the same for everybody. */
  const [isMember, setMember] = useState(initial !== undefined);
  /** False on the server and while a part hydrates late, so that both draw the same. */
  const isHydrated = useSyncExternalStore(never, () => true, () => false);
  // For `initial`: it is the list of whoever was there when the page was made.
  const [isPagePerson] = useState(() => (initial ? rememberPerson() : null));

  useSessionChange(useCallback((sessionChange) => setMember(sessionChange === "signed-in"), []));

  const start = useEffectEvent(() => {
    if (!initial || !isPagePerson?.()) return;
    // Both at once, before the query below can ask for what the server read.
    void shopQueryClient().cancelQueries({ queryKey });
    writeList(initial);
  });

  // Stands above the query, so that it runs first.
  useEffect(() => start(), []);

  // The hint saves a call that is known to answer "nobody"; a sign-in on this page counts also without it.
  const { data } = useQuery({ ...addressList, enabled: isHydrated && (isMember || visitorHint(document.cookie).session) });
  const addresses = (isHydrated ? data : undefined) ?? initial ?? null;
  const current = addresses?.find(({ isDefault }) => isDefault) ?? addresses?.[0] ?? null;

  /** Whether the shop took the change; a refusal is told here. */
  async function tryChange(edit: Edit, shown: AccountAddress[], send: () => Promise<unknown>, refused: string): Promise<boolean> {
    try {
      await change(edit, shown, send);

      return true;
    } catch (error) {
      tell({ description: readableApiError(error), title: refused, tone: "danger" });

      return false;
    }
  }

  return {
    addresses,
    /** Makes it the default address. The text of the success belongs to the place. */
    async choose(address: AccountAddress, title: string) {
      if (addresses === null || address.id === current?.id) return;
      const isDone = await tryChange((list) => withDefault(list, address.id), addresses, () => browserApi.customers.setDefaultAddress({ addressId: address.id }), "انتخاب آدرس ناموفق بود");

      if (isDone) tell({ description: address.label ? `${address.label} — ${address.city}` : address.city, title, tone: "success" });
    },
    current,
    /** False for a guest. Good once the list was opened. */
    isMember,
    /** Shows the list and reads it again, because another tab may have changed it. */
    open(show: () => void) {
      const isKnown = visitorHint(document.cookie).session;
      const client = shopQueryClient();

      setMember(isKnown);
      show();
      // A first list on its way is older than this opening, and an invalidation alone would keep waiting for it.
      if (isKnown) void client.cancelQueries({ queryKey }).then(() => client.invalidateQueries({ queryKey }));
    },
    async remove(id: AddressId) {
      if (addresses === null) return;
      const isDone = await tryChange((list) => list.filter((address) => address.id !== id), addresses, () => browserApi.customers.removeAddress({ addressId: id }), "حذف آدرس ناموفق بود");

      if (isDone) tell({ title: "آدرس حذف شد", tone: "info" });
    },
    /** Takes an address that the sheet saved: a new one or a changed one. */
    take(saved: AccountAddress) {
      void confirm(() => {
        const list = readList() ?? addresses ?? [];
        const isKnown = list.some(({ id }) => id === saved.id);
        const next = isKnown ? list.map((address) => (address.id === saved.id ? saved : address)) : [...list, saved];

        writeList(saved.isDefault ? withDefault(next, saved.id) : next);
      }, rememberPerson());
    },
  };
}

export type DeliveryAddress = ReturnType<typeof useDeliveryAddress>;
