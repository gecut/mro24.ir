"use client";

import { useRef, useState } from "react";

import { sanitizePhoneNumber } from "@/modules/auth/features";
import { findProvince, IRAN_PROVINCES } from "@nexload-sdk/persian/geo";

import type {
  AddressFieldErrors,
  AddressFormField,
  AddressFormValues,
  AddressPayload,
} from "./address.schema";
import type { AccountAddress, DeliveryArea } from "./profile.types";

import { cityOptions, listedCity, otherCityId } from "./_delivery-city.util";
import { useMapPoint } from "./_map-point.feature.client";
import {
  addressFormFieldErrors,
  addressFormSchema,
  addressFormValues,
  toAddressPayload,
} from "./address.schema";

const provinces = IRAN_PROVINCES.map((province) => ({
  id: province.code,
  label: province.nameFa,
}));

export type AccountAddressFormOptions = {
  /** The address to change; none for a new one. It is read once, so another address needs a new form. */
  address?: AccountAddress | null;
  /** The cities to choose from; null lets the customer write any city. */
  deliveryArea: DeliveryArea | null;
  onSubmit: (payload: AddressPayload) => unknown;
};

/** The form of one address: its values, its checks and what goes to the shop. */
export function useAccountAddressForm({ address, deliveryArea, onSubmit }: AccountAddressFormOptions) {
  const [values, setValues] = useState<AddressFormValues>(() =>
    addressFormValues(address),
  );
  const [errors, setErrors] = useState<AddressFieldErrors>({});
  /** «شهر دیگر» was chosen, so the city is written. An address of before may name one too. */
  const [isOtherChosen, setOtherChosen] = useState(
    () => deliveryArea !== null && Boolean(address?.city) && listedCity(deliveryArea, address?.city ?? "") === null,
  );
  // Mirrors the values at once: the answer of the map comes later than the words that the customer typed meanwhile.
  const latest = useRef(values);

  function apply(change: Partial<AddressFormValues>) {
    latest.current = { ...latest.current, ...change };
    setValues(latest.current);
    setErrors((current) => ({ ...current, ...Object.fromEntries(Object.keys(change).map((field) => [field, undefined])) }));
  }

  const map = useMapPoint(address?.position ?? null, (change) => apply(change(latest.current)));

  function set(field: AddressFormField, value: string) {
    const next =
      field === "recipientPhone" ? sanitizePhoneNumber(value) : value;

    apply({ [field]: next });
  }

  const listed = deliveryArea && listedCity(deliveryArea, values.city);
  const writesCity = deliveryArea === null || (!deliveryArea.isClosed && isOtherChosen && listed === null);

  function chooseCity(id: null | number | string) {
    const isOther = id === otherCityId;

    setOtherChosen(isOther);
    set("city", isOther || id === null ? "" : String(id));
  }

  function submit() {
    const result = addressFormSchema.safeParse(values);

    // An address of before may name a city where the shop does not deliver: it has to be chosen again.
    const isOutside = deliveryArea !== null && deliveryArea.isClosed && listed === null;

    if (!result.success || isOutside) {
      setErrors({
        ...(result.success ? {} : addressFormFieldErrors(result.error)),
        ...(isOutside ? { city: "شهر را از فهرست انتخاب کنید." } : {}),
      });

      return;
    }

    void onSubmit(toAddressPayload({ ...result.data, city: listed ?? result.data.city }, map.position));
  }

  return {
    /** The city from the list of the shop; null while the customer writes any city. */
    cityChoice: deliveryArea && {
      choose: chooseCity,
      id: listed ?? (writesCity ? otherCityId : null),
      options: cityOptions(deliveryArea),
    },
    errors,
    /** The point of the address on the map; an address needs none. */
    map,
    /** The chosen one of `provinces`, or null. */
    provinceId: findProvince(values.province)?.code ?? null,
    provinces,
    selectProvince: (id: null | number | string) =>
      set("province", findProvince(String(id))?.nameFa ?? ""),
    set,
    /** Sends a complete form; otherwise every field that is wrong gets its error. */
    submit,
    values,
    /** The city is written, not chosen. */
    writesCity,
  };
}

export type AccountAddressForm = ReturnType<typeof useAccountAddressForm>;
