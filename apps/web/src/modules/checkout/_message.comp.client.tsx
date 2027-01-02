"use client";

import Link from "next/link";
import { useEffect, useRef } from "react";

import type { Notice } from "@/shared/lib";

import { orderAddress } from "./_order-address.util";

export type CheckoutMessageProps = {
  message: null | Notice;
  /** The placed order whose payment did not start; the message leads to the dashboard, where it can be paid. */
  unpaidOrderId: null | number | string;
};

/**
 * What a press to pay ended with, above its button, because it must stay until the next press. A `warning` takes the focus: a
 * changed total, and an order that still waits for its payment.
 */
export function CheckoutMessage({ message, unpaidOrderId }: CheckoutMessageProps) {
  const region = useRef<HTMLDivElement>(null);
  const needsReading = message?.tone === "warning";

  useEffect(() => {
    if (needsReading) region.current?.focus();
  }, [message, needsReading]);

  return (
    <div ref={region} aria-live={needsReading ? "polite" : "assertive"} className="outline-none" tabIndex={-1}>
      {message === null ? null : (
        <div className="space-y-2 rounded-lg bg-background p-3 text-xs font-bold text-foreground">
          <p>{message.text}</p>
          {unpaidOrderId === null ? null : (
            <Link className="inline-block text-primary hover:underline" data-press="text" href={orderAddress(unpaidOrderId)}>
              مشاهده در داشبورد
            </Link>
          )}
        </div>
      )}
    </div>
  );
}
