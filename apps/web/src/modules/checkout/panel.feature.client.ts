"use client";

import { ORPCError } from "@orpc/client";
import { useEffect, useEffectEvent, useRef, useState } from "react";
import { match } from "ts-pattern";

import type { Notice, Tell } from "@/shared/lib";

import { type CartData, useCart } from "@/modules/carts/features";
import { browserApi, readableApiError, useVisitEvent } from "@/shared/lib/client";

import type { ConfirmedOrder } from "./_place-and-pay.service";
import type { CheckoutAddress, CheckoutCart, CheckoutPreview, CheckoutPreviewFailure, CheckoutState } from "./_state.types";

import { type CheckoutDraft, readCheckoutDraft, writeCheckoutDraft } from "./_draft.service";
import { noteMaxLength, noteOf } from "./_note.util";
import { useCheckoutPayment } from "./_payment.feature.client";
import { previewFailure } from "./_preview-failure.util";
import { emptyCheckoutState, readCheckoutState, resolveCheckoutState } from "./_state.service";
import { useCheckoutSteps } from "./_steps.feature.client";

const danger = (text: string): Notice => ({ text, tone: "danger" });

/** The goods and their counts, to tell whether two carts are the same. */
const goodsOf = ({ items }: Pick<CartData, "items">) => items.map(({ quantity, variant }) => `${variant.id}:${quantity}`).sort().join(" ");

export type CheckoutCustomer = {
  id: string;
  /** Null for a member who gave no name yet. */
  name: null | string;
  phone: string;
};

export type CheckoutPanelOptions = {
  customer: CheckoutCustomer;
  initial: CheckoutState;
  /** Says what an action did. */
  tell: Tell;
};

export type CheckoutPanelFeature = ReturnType<typeof useCheckoutPanel>;

/**
 * The checkout in its two steps. The details: the receiver, the address, the way of sending, a note and a discount code. The
 * payment: one order for the amounts that the customer saw, and the gateway.
 */
export function useCheckoutPanel({ customer, initial, tell }: CheckoutPanelOptions) {
  const [addresses, setAddresses] = useState<CheckoutAddress[]>(
    initial.addresses,
  );
  const [cart, setCart] = useState<CheckoutCart>(initial.cart);
  const [preview, setPreview] = useState<CheckoutPreview | null>(
    initial.preview,
  );
  const [loadFailure, setLoadFailure] = useState(initial.previewFailure);
  const [addressId, setAddressId] = useState(initial.addressId);
  const [shippingMethodId, setShippingMethodId] = useState(
    initial.shippingMethodId,
  );
  const [discountInput, setDiscountInput] = useState("");
  const [appliedDiscountCode, setAppliedDiscountCode] = useState<
    string | undefined
  >();
  /** What is being read: the whole checkout, or the amounts for a new choice. */
  const [reading, setReading] = useState<"all" | "amounts" | null>(null);
  const [message, setMessage] = useState<Notice | null>(null);
  const [waitingOrderId, setWaitingOrderId] = useState(initial.waitingOrderId);
  const [note, setNote] = useState("");
  const { cart: shopCart, pendingItemIds, refreshCart } = useCart();
  const steps = useCheckoutSteps({ memberName: customer.name, tell });
  const lastRead = useRef(0);
  // A ref beside `reading`, because a press can come before the page is drawn again.
  const isReading = useRef(false);

  function applyCheckoutState(state: CheckoutState) {
    setAddressId(state.addressId);
    setAddresses(state.addresses);
    setCart(state.cart);
    setPreview(state.preview);
    setLoadFailure(state.previewFailure);
    setShippingMethodId(state.shippingMethodId);
    setWaitingOrderId(state.waitingOrderId);
  }

  /**
   * Shows the empty cart when that is why the shop refused. The cart may have become an order: in another tab, or by a
   * press to pay whose answer was lost. False when the refusal is about something else.
   */
  async function showEmptiedCart(error: unknown, isLast: () => boolean = () => true): Promise<boolean> {
    if (!(error instanceof ORPCError) || error.code !== "CONFLICT") return false;
    try {
      const nextCart = await browserApi.cart.get({});

      if (nextCart.items.length > 0) return false;
      // The rest of the shop still shows the ordered goods, and the next add would count on top of them.
      void refreshCart();
      const state = await emptyCheckoutState(browserApi, nextCart);

      if (isLast()) applyCheckoutState(state);

      return true;
    } catch {
      // The API client logged the failure; the refusal itself is told then.
      return false;
    }
  }

  /** The last read wins: the answer to an earlier one is dropped, and only the last one ends the waiting. */
  function beginRead(what: "all" | "amounts") {
    const id = ++lastRead.current;
    const isLast = () => id === lastRead.current;

    isReading.current = true;
    setReading(what);

    return {
      end: () => {
        if (!isLast()) return;
        isReading.current = false;
        setReading(null);
      },
      isLast,
    };
  }

  async function load() {
    if (isLocked()) return;
    const read = beginRead("all");

    setMessage(null);
    // The first state is priced without a code, so a code of before is no longer applied.
    setAppliedDiscountCode(undefined);
    try {
      const state = await resolveCheckoutState(browserApi);

      if (read.isLast()) applyCheckoutState(state);
    } catch (error) {
      if (read.isLast()) setMessage(danger(readableApiError(error)));
    } finally {
      read.end();
    }
  }

  function tellWrongCode(description: string) {
    tell({ description, title: "کد تخفیف نامعتبر است", tone: "danger" });
  }

  /**
   * One preview call for the new selection. The server falls back to its first method when the
   * requested one does not serve the address, and the panel takes its selection from the answer.
   * Without `nextDiscountCode` the applied code stays; null takes it off.
   * `options` is for an address that was saved a moment ago and is not in the list of this render yet.
   * With `requireAppliedDiscount`, a preview whose code was not applied is returned but not shown.
   */
  async function updatePreview(
    nextAddressId: string,
    nextShippingId: string,
    nextDiscountCode: null | string = appliedDiscountCode ?? null,
    { options = addresses, requireAppliedDiscount = false }: { options?: CheckoutAddress[]; requireAppliedDiscount?: boolean } = {},
  ): Promise<CheckoutPreview | null> {
    const selectedAddress = options.find(
      (item) => String(item.id) === nextAddressId,
    );

    // Without any address the shop still prices the goods.
    if (!selectedAddress && options.length > 0) return null;
    const read = beginRead("amounts");

    setMessage(null);
    try {
      const knownShipping = preview?.availableShippingMethods.find(
        (item) => String(item.id) === nextShippingId,
      );
      const nextState = await readCheckoutState(browserApi, {
        ...(selectedAddress ? { addressId: selectedAddress.id } : {}),
        ...(nextDiscountCode ? { discountCode: nextDiscountCode } : {}),
        ...(knownShipping ? { shippingMethodId: knownShipping.id } : {}),
      });

      if (!read.isLast()) return null;
      if (
        requireAppliedDiscount &&
        nextState.preview?.discountResult.status !== "applied"
      )
        return nextState.preview;
      applyCheckoutState(nextState);

      return nextState.preview;
    } catch (error) {
      if (!(await showEmptiedCart(error, read.isLast)) && read.isLast()) {
        // A new code the preview rejects keeps the last valid preview and marks only the field.
        const failure = previewFailure(error, {
          isNewDiscountCode: requireAppliedDiscount && Boolean(nextDiscountCode),
        });
        match(failure.target)
          .with("discount", () => tellWrongCode(failure.text))
          .with("page", () => setMessage(danger(failure.text)))
          .exhaustive();
      }

      return null;
    } finally {
      read.end();
    }
  }

  /** Applies the code in the field; an empty field takes the applied one off. */
  async function submitDiscount() {
    if (isLocked() || isReading.current) return;
    const code = discountInput.trim();

    if (code === "" && appliedDiscountCode === undefined) {
      tellWrongCode("کد تخفیف را وارد کنید.");

      return;
    }
    const nextPreview = await updatePreview(addressId, shippingMethodId, code || null, { requireAppliedDiscount: code !== "" });

    if (!nextPreview) return;
    if (code !== "" && nextPreview.discountResult.status !== "applied") {
      tellWrongCode("این کد برای سبد فعلی قابل استفاده نیست.");

      return;
    }
    resetCheckoutIntent();
    setAppliedDiscountCode(code || undefined);
    setDiscountInput(code);
    tell(code === "" ? { title: "کد تخفیف حذف شد", tone: "info" } : { title: "کد تخفیف اعمال شد", tone: "success" });
  }

  /** After a refused total: the new amounts for the same choices. The customer reads them and presses pay again. */
  async function showNewAmounts({ discountCode, shippingMethodId }: ConfirmedOrder) {
    // Also for a pickup, so the chosen address is still there when the customer goes back to a delivery.
    const chosenAddressId = addresses.find((item) => String(item.id) === addressId)?.id;

    // Not a `beginRead`: the pay button is already pending, and disabling it as well would drop the keyboard focus from it.
    // No other read can come between, because the choices are locked and a payment waits for a read on its way.
    try {
      const nextState = await readCheckoutState(browserApi, {
        ...(chosenAddressId ? { addressId: chosenAddressId } : {}),
        ...(discountCode ? { discountCode } : {}),
        shippingMethodId,
      });

      applyCheckoutState(nextState);
      if (discountCode && nextState.preview?.discountResult.status !== "applied") {
        setAppliedDiscountCode(undefined);
      }
      setMessage({
        text: "مبلغ سفارش تغییر کرده است و هنوز سفارشی ثبت نشده است. مبلغ تازه را ببینید و دوباره تأیید کنید.",
        tone: "warning",
      });
    } catch {
      // The API client logged the failure. The old amount must not stay payable, so the panel gives way to a retry.
      setPreview(null);
      setLoadFailure({
        kind: "failed",
        message: "مبلغ سفارش تغییر کرده است، اما مبلغ تازه خوانده نشد. هنوز سفارشی ثبت نشده است.",
      });
    }
  }

  const selectedAddress = addresses.find((item) => String(item.id) === addressId);
  const selectedShipping = preview?.availableShippingMethods.find((item) => String(item.id) === shippingMethodId);
  /** The customer takes the goods at the shop, so the order needs no address. */
  const isPickup = selectedShipping?.provider === "pickup";
  const payment = useCheckoutPayment({
    confirmed: preview && selectedShipping && (isPickup || selectedAddress)
      ? {
          ...(selectedAddress && !isPickup ? { addressId: selectedAddress.id } : {}),
          ...(appliedDiscountCode ? { discountCode: appliedDiscountCode } : {}),
          expectedTotal: preview.finalAmount,
          ...noteOf(note),
          shippingMethodId: selectedShipping.id,
        }
      : null,
    onPriceChanged: showNewAmounts,
    onRefused: showEmptiedCart,
    setMessage,
  });
  const { isPending, resetCheckoutIntent, unpaidOrderId } = payment;
  /** Nothing changes while a press to go on or to pay is on its way, and once the order is placed. */
  const isLocked = () => steps.isBusy() || payment.isLocked();

  /** Why nothing is sent to the chosen address; null when a method does. A pickup may be offered all the same. */
  function shippingProblem(): null | string {
    if (preview === null || preview.availableShippingMethods.some(({ provider }) => provider !== "pickup")) return null;
    if (selectedAddress === undefined) return "برای دیدن روش ارسال، ابتدا آدرس تحویل خود را ثبت کنید.";

    return preview.needsAddressPoint
      ? "این آدرس نقطه‌ای روی نقشه ندارد؛ آن را ویرایش کنید یا آدرس دیگری انتخاب کنید."
      : "به این آدرس ارسال نداریم؛ آدرس دیگری انتخاب کنید.";
  }

  /** What the order still needs before the press, beside the name. */
  function missingChoice(noAddress: string): null | string {
    if (selectedAddress === undefined && !isPickup) return noAddress;

    return selectedShipping === undefined ? shippingProblem() ?? "لطفاً روش ارسال را انتخاب کنید." : null;
  }

  /** The goods of the cart changed on this page, such as a suggestion that was added: the amounts are read again. */
  const readChangedCart = useEffectEvent((goods: string) => {
    // An emptied cart may have become the order of this page, so a press to pay finds that out.
    if (goods === "" || goods === goodsOf(cart) || isLocked()) return;
    resetCheckoutIntent();
    void updatePreview(addressId, shippingMethodId);
  });
  const shownGoods = shopCart === null || pendingItemIds.size > 0 ? "" : goodsOf(shopCart);

  useEffect(() => {
    let isLatest = true;

    // After the effect, because the reading changes the state of this page at once.
    queueMicrotask(() => {
      if (isLatest) readChangedCart(shownGoods);
    });

    return () => {
      isLatest = false;
    };
  }, [shownGoods]);

  // The goods alone: the total with delivery is not known before there is an address.
  useVisitEvent(
    cart.items.length === 0
      ? null
      : {
          amount: cart.subtotal,
          itemCount: cart.items.reduce((count, item) => count + item.quantity, 0),
          name: "begin-checkout",
        },
  );

  // The placed order keeps its address, method and code, and its cart is gone, so no new preview can be read.
  const canChoose = !isPending && !steps.isChecking && unpaidOrderId === null;

  /** The amounts on the page may belong to an earlier choice while new ones are read, so nothing is paid then. */
  async function payShownAmount() {
    if (isReading.current || payment.isPending) return;
    // A placed order is complete: only its payment is left.
    const missing = () => (unpaidOrderId === null ? missingChoice("لطفاً پیش از پرداخت، آدرس تحویل را ثبت یا انتخاب کنید.") : null);

    if (await steps.readyToPay(missing)) await payment.pay();
  }

  function chooseAddress(nextId: string) {
    const chosen = addresses.find(({ id }) => String(id) === nextId);

    if (isLocked() || chosen === undefined) return;
    setAddressId(nextId);
    resetCheckoutIntent();
    void updatePreview(nextId, shippingMethodId);
    tell({ description: [chosen.label, chosen.city].filter(Boolean).join(" — "), title: "آدرس تحویل انتخاب شد", tone: "info" });
  }

  /** Chooses an address that was saved a moment ago. */
  function takeAddress(saved: CheckoutAddress) {
    const options = [...addresses.filter(({ id }) => id !== saved.id), saved];

    setAddresses(options);
    // The placed order keeps its own address.
    if (isLocked()) return;
    setAddressId(String(saved.id));
    resetCheckoutIntent();
    void updatePreview(String(saved.id), shippingMethodId, undefined, { options });
  }

  function chooseShipping(nextId: string) {
    if (isLocked()) return;
    setShippingMethodId(nextId);
    resetCheckoutIntent();
    void updatePreview(addressId, nextId);
  }

  const draft: CheckoutDraft = {
    appliedCode: appliedDiscountCode ?? "",
    codeInput: discountInput,
    note,
    recipientName: steps.recipient.input,
    shippingMethodId,
    step: steps.step,
  };
  const draftText = JSON.stringify(draft);
  const [isRestored, setRestored] = useState(false);

  const restoreDraft = useEffectEvent(() => {
    const stored = readCheckoutDraft(customer.id);

    setRestored(true);
    // An empty cart may have become an order, and that order needs none of it.
    if (stored === null || cart.items.length === 0) return;
    steps.restore(stored);
    setNote(stored.note);
    setDiscountInput(stored.codeInput);
    if (stored.appliedCode === "" && (stored.shippingMethodId === "" || stored.shippingMethodId === shippingMethodId)) return;
    void updatePreview(addressId, stored.shippingMethodId, stored.appliedCode || null).then((nextPreview) => {
      if (nextPreview?.discountResult.status === "applied") setAppliedDiscountCode(stored.appliedCode);
    });
  });

  useEffect(() => {
    let isLatest = true;

    // After the effect, because the draft changes the state of this page at once.
    queueMicrotask(() => {
      if (isLatest) restoreDraft();
    });

    return () => {
      isLatest = false;
    };
  }, []);

  const keepDraft = useEffectEvent(() => {
    if (cart.items.length > 0 && !payment.isLocked()) writeCheckoutDraft(customer.id, draft);
  });

  useEffect(() => {
    if (isRestored) keepDraft();
  }, [draftText, isRestored]);

  /** Why there are no amounts to show. A conflict cannot be read away: the cart has to change. */
  function failureNow(): Omit<CheckoutPreviewFailure, "message"> & { message: null | string } {
    if (loadFailure?.kind === "conflict") return loadFailure;

    return { kind: "failed", message: message?.text ?? loadFailure?.message ?? null };
  }

  return {
    address: {
      choose: chooseAddress,
      id: addressId,
      options: addresses,
      selected: selectedAddress,
      take: takeAddress,
    },
    can: {
      /** False from a press to go on until its answer, and for good once the order is placed. */
      choose: canChoose,
      // It stays true while a payment is on its way: `isPending` says that, and a button that is disabled loses the focus.
      pay: reading === null,
    },
    cart,
    discount: {
      canSubmit: canChoose && reading === null,
      input: discountInput,
      setInput: (value: string) => {
        if (!isLocked()) setDiscountInput(value);
      },
      submit: submitDiscount,
    },
    /** A press to go on or to pay is being checked. */
    isChecking: steps.isChecking,
    /** The whole checkout is read again. */
    isLoading: reading === "all",
    /** A payment is on its way; it stays so while the browser leaves for the gateway. */
    isPending,
    /** The amounts for a new choice are on their way. */
    isPreviewPending: reading === "amounts",
    /** What the customer writes for the courier. */
    note: {
      input: note,
      maxLength: noteMaxLength,
      set: (value: string) => {
        if (isLocked()) return;
        setNote(value.slice(0, noteMaxLength));
        resetCheckoutIntent();
      },
    },
    notice: message,
    pay: payShownAmount,
    reload: load,
    recipient: {
      ...steps.recipient,
      phone: customer.phone,
      setInput: (value: string) => {
        if (!isLocked()) steps.recipient.setInput(value);
      },
    },
    shipping: {
      choose: chooseShipping,
      id: shippingMethodId,
      isPickup,
      /** Why no method brings the goods to the address, in one sentence. */
      problem: shippingProblem(),
      selected: selectedShipping,
    },
    step: {
      /** Back to the details. */
      edit: () => {
        if (!isLocked()) steps.edit();
      },
      now: steps.step,
      proceed: () => (payment.isLocked() ? undefined : steps.proceed(() => missingChoice("لطفاً یک آدرس تحویل انتخاب یا ثبت کنید."))),
    },
    /** The placed order whose payment did not start. */
    unpaidOrderId,
    /** With an empty cart: the order that waits for its payment, because the cart may have become that order. */
    waitingOrderId,
    // Either the amounts, or why there are none.
    ...(preview ? { failure: null, preview } : { failure: failureNow(), preview: null }),
  };
}
