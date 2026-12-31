"use client";

import { useRef, useState } from "react";

import { browserApi } from "@/shared/lib/client";
import { findProvince } from "@nexload-sdk/persian/geo";

import type { AddressFormValues, AddressPosition } from "./address.schema";

/** The fields that the map can fill. */
type LocatedValues = Pick<AddressFormValues, "addressLine" | "city" | "province">;

/**
 * The point of an address on the map. A new point fills street, city and province with what the map service knows, but
 * never over words of the customer: only an empty field, or one that still holds what an earlier point wrote. The map
 * may fail at any step, and the form can be finished without it.
 */
export function useMapPoint(initial: AddressPosition | null, fill: (change: (now: AddressFormValues) => Partial<LocatedValues>) => void) {
  const [position, setPosition] = useState(initial);
  const [isLocating, setLocating] = useState(false);
  /** What the last point wrote into the form. */
  const written = useRef<Partial<LocatedValues>>({});
  const lastQuestion = useRef(0);

  async function place(next: AddressPosition) {
    const question = ++lastQuestion.current;

    setPosition(next);
    setLocating(true);
    // The API client logged a failure; the customer writes the address then.
    const located = await browserApi.customers.locateAddress(next).then((answer) => answer.located, () => null);

    if (question !== lastQuestion.current) return;
    setLocating(false);
    if (located === null) return;
    const known: LocatedValues = {
      addressLine: located.addressLine,
      city: located.city ?? "",
      province: findProvince(located.province ?? "")?.nameFa ?? "",
    };

    fill((now) => {
      const change = Object.fromEntries(
        (Object.keys(known) as (keyof LocatedValues)[])
          .filter((field) => known[field] !== "" && (now[field].trim() === "" || now[field] === written.current[field]))
          .map((field) => [field, known[field]]),
      ) as Partial<LocatedValues>;

      written.current = { ...written.current, ...change };

      return change;
    });
  }

  function clear() {
    lastQuestion.current += 1;
    setLocating(false);
    setPosition(null);
  }

  return {
    /** Takes the point off; the written address stays. */
    clear,
    /** The address of the point is being read. */
    isLocating,
    place,
    position,
  };
}
