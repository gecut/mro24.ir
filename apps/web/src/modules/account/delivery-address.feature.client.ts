"use client";

import { ORPCError } from "@orpc/client";
import { MutationObserver, type QueryClient, type QueryKey, useMutationState, useQuery } from "@tanstack/react-query";
import { useCallback, useEffect, useEffectEvent, useState, useSyncExternalStore } from "react";

import type { Tell, ToastMessage } from "@/shared/lib";

import { apiQueries, browserApi, readableApiError, rememberPerson, shopQueryClient, useSessionChange, visitorHint } from "@/shared/lib/client";

import type { AccountAddress } from "./profile.types";

type AddressId = AccountAddress["id"];
type Edit = (list: AccountAddress[]) => AccountAddress[];
/** A change on its way: what it does to the list, and whether the person who made it is still there. */
type Waiting = { edit: Edit; isSamePerson: () => boolean };

export type DeliveryAddressOptions = {
  /** What the server read for this page; without it the browser asks for the addresses. */
  initial?: AccountAddress[];
  tell: Tell;
};

const queryKey: QueryKey = apiQueries.customers.listAddresses.queryKey({ input: {} });
/**
 * One list for the header and the dashboard: a choice in one shows in the other. Only an event makes it old. It holds what
 * the shop knows; the changes that still wait are applied when it is read, so a refused one only has to go.
 */
const addressList = { ...apiQueries.customers.listAddresses.queryOptions({ input: {} }), staleTime: Infinity };
const readList = () => shopQueryClient().getQueryData<AccountAddress[]>(queryKey);
const writeList = (list: AccountAddress[] | ((now: AccountAddress[] | undefined) => AccountAddress[] | undefined)) =>
  shopQueryClient().setQueryData<AccountAddress[]>(queryKey, list);
const never = () => () => {};
/** The lists of the server that were written, each into the client of its window. */
const taken = new WeakMap<AccountAddress[], QueryClient>();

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

/** Sends a change; until the shop answers it shows through `useMutationState`. `shown` is the list that the visitor sees. */
async function change(waiting: Waiting, shown: AccountAddress[], send: () => Promise<unknown>): Promise<void> {
  const client = shopQueryClient();
  const { edit, isSamePerson } = waiting;

  await new MutationObserver<unknown, Error, Waiting>(client, {
    mutationFn: () => {
      // It waited for the change before it, and somebody else may be there now: then it is not theirs to send.
      if (!isSamePerson()) throw new ORPCError("UNAUTHORIZED");

      return send();
    },
    mutationKey: queryKey,
    // The answer may be lost after the shop saved the change, so the list is read again.
    onError: () => {
      if (isSamePerson()) void client.invalidateQueries({ queryKey });
    },
    onSuccess: async () => {
      // Another person, or the same one after a new password or name: nothing is written, the list is read again.
      if (!isSamePerson()) return void client.invalidateQueries({ queryKey });
      await confirm(() => writeList((now) => edit(now ?? shown)), isSamePerson);
    },
    // One after the other, so that the shop gets the changes in the order of the presses.
    scope: { id: "addresses" },
  }).mutate(waiting);
}

/** The addresses of the member and the one that the next order goes to: the default address of the account. */
export function useDeliveryAddress({ initial, tell }: DeliveryAddressOptions) {
  /** Decided when the list is opened: the page itself is the same for everybody. */
  const [isMember, setMember] = useState(initial !== undefined);
  /** False on the server and while a part hydrates late, so that both draw the same. */
  const isHydrated = useSyncExternalStore(never, () => true, () => false);
  useSessionChange(useCallback((sessionChange) => setMember(sessionChange === "signed-in"), []));

  const start = useEffectEvent(() => {
    const client = shopQueryClient();

    // Once: a kept page that is shown again holds a list that is older than what happened since.
    if (!initial || taken.get(initial) === client) return;
    taken.set(initial, client);
    // Both at once, before the query below can ask for what the server read.
    void client.cancelQueries({ queryKey });
    writeList(initial);
  });

  // Stands above the query, so that it runs first.
  useEffect(() => start(), [initial]);

  // The hint saves a call that is known to answer "nobody"; a sign-in on this page counts also without it.
  const { data } = useQuery({ ...addressList, enabled: isHydrated && (isMember || visitorHint(document.cookie).session) });
  const waiting = useMutationState({ filters: { mutationKey: queryKey, status: "pending" }, select: (mutation) => mutation.state.variables as Waiting });
  const known = (isHydrated ? data : undefined) ?? initial ?? null;
  const edits = isHydrated ? waiting.filter(({ isSamePerson }) => isSamePerson()) : [];
  const addresses = known && edits.reduce((list, { edit }) => edit(list), known);
  const current = addresses?.find(({ isDefault }) => isDefault) ?? addresses?.[0] ?? null;

  /** Makes the change and tells how it went, as long as the person who pressed is still there. */
  async function tryChange(edit: Edit, shown: AccountAddress[], send: () => Promise<unknown>, { done, refused }: { done: ToastMessage; refused: string }) {
    const isSamePerson = rememberPerson();

    try {
      await change({ edit, isSamePerson }, shown, send);
      if (isSamePerson()) tell(done);
    } catch (error) {
      if (isSamePerson()) tell({ description: readableApiError(error), title: refused, tone: "danger" });
    }
  }

  return {
    addresses,
    /** Makes it the default address. The text of the success belongs to the place. */
    async choose(address: AccountAddress, title: string) {
      if (addresses === null || address.id === current?.id) return;
      await tryChange((list) => withDefault(list, address.id), addresses, () => browserApi.customers.setDefaultAddress({ addressId: address.id }), {
        done: { description: address.label ? `${address.label} — ${address.city}` : address.city, title, tone: "success" },
        refused: "انتخاب آدرس ناموفق بود",
      });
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
      await tryChange((list) => list.filter((address) => address.id !== id), addresses, () => browserApi.customers.removeAddress({ addressId: id }), {
        done: { title: "آدرس حذف شد", tone: "info" },
        refused: "حذف آدرس ناموفق بود",
      });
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
