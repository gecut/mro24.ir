"use client";

import { Button } from "@heroui/react";

import { usePayAgain } from "./pay-again.feature.client";

/** The first way on after a payment that failed. */
export function PayAgain({ orderId }: { orderId: number }) {
  const { error, isPending, pay } = usePayAgain(orderId);

  return (
    <>
      {error === null ? null : (
        <p className="w-full text-xs font-bold text-foreground" role="alert">
          {error}
        </p>
      )}
      <Button className="rounded-lg px-6 text-sm font-bold" isPending={isPending} onPress={() => void pay()} variant="primary">
        {isPending ? "در حال انتقال به درگاه..." : "پرداخت دوباره"}
      </Button>
    </>
  );
}
