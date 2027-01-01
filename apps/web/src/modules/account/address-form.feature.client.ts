"use client";

import { useEffect, useEffectEvent, useRef, useState } from "react";

import type { Tell } from "@/shared/lib";

import { browserApi, readableApiError } from "@/shared/lib/client";

import type { AccountAddress } from "./profile.types";

import { firstPlace } from "./_address-map.feature.client";
import { addressFormSchema, type AddressFormValues, type AddressPosition } from "./address.schema";

export type AddressFormOptions = {
  /** The address to change; null adds one. */
  address: AccountAddress | null;
  /** The map stands above the fields, so it writes them. */
  hasMap: boolean;
  /** What to say when a field is empty. */
  missing: string;
  /** The title must be written; otherwise a new address without one gets a general title. */
  needsLabel: boolean;
  /** The shop has the address; a new one is the default address now. */
  onSaved: (address: AccountAddress) => void;
  tell: Tell;
};

/**
 * The form of one address: title, city and the address itself, and the point when the customer chose one on the map. A
 * point writes the city and the address; words that the customer typed stay.
 */
export function useAddressForm({ address, hasMap, missing, needsLabel, onSaved, tell }: AddressFormOptions) {
  const [values, setValues] = useState<AddressFormValues>({ addressLine: address?.addressLine ?? "", city: address?.city ?? "", label: address?.label ?? "" });
  const [position, setPosition] = useState<AddressPosition | null>(address?.position ?? null);
  /** What the map service knows about the point under the pin. */
  const [located, setLocated] = useState<null | string>(null);
  const [isLocating, setLocating] = useState(hasMap && address === null);
  const [isSaving, setSaving] = useState(false);
  const isBusy = useRef(false);
  const typed = useRef(new Set<keyof AddressFormValues>());
  const lastQuestion = useRef(0);

  /** Reads the address of a point into the fields. */
  function locate(point: AddressPosition, isOwn = false): Promise<void> {
    const question = ++lastQuestion.current;

    // The API client logged a failure; the customer writes the address then.
    return browserApi.customers.locateAddress(point).then((result) => result.located, () => null).then((answer) => {
      if (question !== lastQuestion.current) return;
      setLocating(false);
      if (answer === null) {
        tell({ description: "لطفاً دوباره تلاش کنید.", title: "دریافت آدرس از نقشه ناموفق بود", tone: "danger" });

        return;
      }
      setLocated(answer.addressLine);
      setValues((now) => ({
        ...now,
        addressLine: typed.current.has("addressLine") ? now.addressLine : answer.addressLine,
        city: typed.current.has("city") || !answer.city ? now.city : answer.city,
      }));
      if (isOwn) tell({ description: answer.addressLine, title: "موقعیت روی نقشه ثبت شد", tone: "success" });
    });
  }

  const start = useEffectEvent(() => {
    // A new address starts with the place that the map shows. It is no point yet: nobody chose it.
    if (hasMap && address === null) void locate(firstPlace);
  });

  useEffect(() => {
    start();

    return () => {
      lastQuestion.current += 1;
    };
  }, []);

  async function store(form: AddressFormValues): Promise<AccountAddress> {
    // Without the map nobody sees that the point belongs to the words of before.
    const isStale = !hasMap && address !== null && (address.addressLine !== form.addressLine || address.city !== form.city);
    const payload = { addressLine: form.addressLine, city: form.city, label: form.label || (address ? null : "آدرس جدید"), position: isStale ? null : position };

    if (address) return browserApi.customers.updateAddress({ addressId: address.id, ...payload });
    const created = await browserApi.customers.createAddress(payload);

    if (created.isDefault) return created;
    // It is stored by now. When it could not be chosen, the customer finds it in the list.
    const isChosen = await browserApi.customers.setDefaultAddress({ addressId: created.id }).then(() => true, () => false);

    return { ...created, isDefault: isChosen };
  }

  async function save() {
    if (isBusy.current) return;
    const isEmpty = !values.city.trim() || !values.addressLine.trim() || (needsLabel && !values.label.trim());
    const form = addressFormSchema.safeParse(values);

    if (isEmpty || !form.success) {
      tell({ title: isEmpty ? missing : form.error?.issues[0]?.message ?? missing, tone: "warning" });

      return;
    }
    isBusy.current = true;
    setSaving(true);
    try {
      const saved = await store(form.data);

      if (address) tell({ title: "آدرس با موفقیت ویرایش شد", tone: "success" });
      else tell({ description: `${saved.label ?? ""} — ${saved.city}`, title: saved.isDefault ? "آدرس جدید ثبت و انتخاب شد" : "آدرس جدید ثبت شد", tone: "success" });
      onSaved(saved);
    } catch (error) {
      tell({ description: readableApiError(error), title: address ? "ویرایش آدرس ناموفق بود" : "ثبت آدرس ناموفق بود", tone: "danger" });
    } finally {
      isBusy.current = false;
      setSaving(false);
    }
  }

  return {
    change(field: keyof AddressFormValues, value: string) {
      typed.current.add(field);
      setValues((now) => ({ ...now, [field]: value }));
    },
    isLocating,
    isSaving,
    /** The address of the point under the pin; null until the map service named one. */
    located,
    /** The customer chose a point on the map. `isOwn`: the place where they are. */
    place(point: AddressPosition, isOwn: boolean) {
      setPosition(point);
      setLocating(true);
      void locate(point, isOwn);
    },
    /** The point of the address when the form opened. */
    position,
    save,
    values,
  };
}

export type AddressForm = ReturnType<typeof useAddressForm>;
